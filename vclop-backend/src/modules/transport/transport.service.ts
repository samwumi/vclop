import { Injectable } from '@nestjs/common';
import { AuditAction, TransportRequestStatus, DisbursementEntityType, DisbursementRecipientType } from '@prisma/client';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../prisma/prisma.service';
import { BusinessException, ResourceNotFoundException } from '../../common/exceptions/app.exceptions';
import { DisbursementService } from '../payments/disbursements/disbursement.service';

@Injectable()
export class TransportService {
  constructor(
    private readonly prisma: PrismaService, 
    private readonly events: EventEmitter2,
    private readonly disbursementService: DisbursementService,
  ) {}
  async list(status?: TransportRequestStatus, location?: string, requesterBranchId?: string) {
    // Build the base where clause
    const requests = await this.prisma.transportRequest.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(location ? { location: { contains: location } } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!requests.length) return requests;

    const appIds = [...new Set(requests.filter(r => r.loanApplicationId).map((r) => r.loanApplicationId!))];
    const requesterIds = [...new Set(requests.map((r) => r.requestedById))];
    const reviewerIds = [...new Set(requests.filter((r) => r.reviewedById).map((r) => r.reviewedById!))];

    const [applications, requesters, reviewers] = await Promise.all([
      appIds.length ? this.prisma.loanApplication.findMany({
        where: { id: { in: appIds } },
        select: {
          id: true,
          applicationNumber: true,
          customer: {
            select: {
              id: true, firstName: true, lastName: true, customerNumber: true,
              branchId: true,
            },
          },
        },
      }) : [],
      this.prisma.user.findMany({ where: { id: { in: requesterIds } }, select: { id: true, firstName: true, lastName: true, branchId: true, department: { select: { id: true, code: true, name: true } } } }),
      reviewerIds.length ? this.prisma.user.findMany({ where: { id: { in: reviewerIds } }, select: { id: true, firstName: true, lastName: true } }) : [],
    ]);

    const appMap = Object.fromEntries(applications.map((a) => [a.id, a]));
    const userMap = Object.fromEntries([...requesters, ...reviewers].map((u) => [u.id, u]));

    let enriched = requests.map((r) => ({
      ...r,
      loanApplication: r.loanApplicationId ? (appMap[r.loanApplicationId] ?? null) : null,
      requestedBy: userMap[r.requestedById] ?? null,
      reviewedBy: r.reviewedById ? (userMap[r.reviewedById] ?? null) : null,
    }));

    // Scope compliance officers to requests from their own branch (where requester's branch matches)
    if (requesterBranchId) {
      const myRequesterIds = requesters
        .filter((u) => u.branchId === requesterBranchId)
        .map((u) => u.id);
      enriched = enriched.filter((r) => myRequesterIds.includes(r.requestedById));
    }

    return enriched;
  }
  async create(payload: { loanApplicationId?: string; purpose: string; location: string; customerCount?: number; distanceKm?: number; estimatedCost?: number; suggestedAmount?: number }, actorId: string) {
    // Validate loan application if provided
    if (payload.loanApplicationId) {
      const application = await this.prisma.loanApplication.findFirst({ where: { id: payload.loanApplicationId, deletedAt: null } });
      if (!application) throw new ResourceNotFoundException('Loan application', payload.loanApplicationId);
    }
    
    const request = await this.prisma.transportRequest.create({
      data: { ...payload, customerCount: payload.customerCount ?? 1, requestedById: actorId },
    });
    this.audit(actorId, AuditAction.CREATE, request.id, 'Created transport request');
    return request;
  }
  async review(id: string, approved: boolean, approvedAmount: number | undefined, reason: string | undefined, actorId: string) {
    const request = await this.find(id);
    if (request.status !== TransportRequestStatus.PENDING && request.status !== TransportRequestStatus.OPERATIONS_REVIEW) throw new BusinessException('Transport request is not awaiting review');
    if (!approved && !reason) throw new BusinessException('A reason is required when rejecting a transport request');
    
    const result = await this.prisma.transportRequest.update({ 
      where: { id }, 
      data: { 
        status: approved ? TransportRequestStatus.APPROVED : TransportRequestStatus.REJECTED, 
        approvedAmount, 
        reason, 
        reviewedById: actorId, 
        reviewedAt: new Date() 
      } 
    });
    
    this.audit(actorId, AuditAction.UPDATE, id, approved ? 'Approved transport request' : 'Rejected transport request');
    
    // Auto-disburse if approved and amount specified
    if (approved && approvedAmount && approvedAmount > 0) {
      try {
        await this.disbursementService.initiateDisbursement({
          entityType: DisbursementEntityType.TRANSPORT,
          entityId: id,
          recipientType: DisbursementRecipientType.EMPLOYEE,
          recipientId: request.requestedById,
          amount: approvedAmount,
          purpose: request.purpose || 'Transport allowance payment',
        });
        this.audit(actorId, AuditAction.CREATE, id, `Initiated automatic disbursement of ₦${approvedAmount.toLocaleString()}`);
      } catch (error) {
        // Log error but don't fail the approval
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('[TransportService] Failed to initiate disbursement:', error);
        this.events.emit('audit.log', {
          userId: actorId,
          action: AuditAction.UPDATE,
          module: 'transport',
          entityId: id,
          entityType: 'TransportRequest',
          description: `Failed to initiate disbursement: ${errorMessage}`,
          isSuccess: false,
        });
      }
    }
    
    return result;
  }
  async markPaid(id: string, actorId: string) {
    const request = await this.find(id);
    
    // Validation: Must be APPROVED and have approvedAmount
    if (request.status !== TransportRequestStatus.APPROVED) {
      throw new Error(`Cannot mark as paid: Transport request must be APPROVED first (current status: ${request.status})`);
    }
    
    if (!request.approvedAmount || Number(request.approvedAmount) <= 0) {
      throw new Error('Cannot mark as paid: Transport request must have an approved amount greater than zero');
    }
    
    // Check if disbursement already exists
    const existingDisbursement = await this.prisma.disbursementTransaction.findFirst({
      where: {
        entityType: DisbursementEntityType.TRANSPORT,
        entityId: id,
      },
    });
    
    if (existingDisbursement) {
      throw new Error('Cannot mark as paid: Disbursement already exists for this transport request');
    }
    
    // Initiate disbursement FIRST
    try {
      await this.disbursementService.initiateDisbursement({
        entityType: DisbursementEntityType.TRANSPORT,
        entityId: id,
        recipientType: DisbursementRecipientType.EMPLOYEE,
        recipientId: request.requestedById,
        amount: Number(request.approvedAmount),
        purpose: request.purpose || 'Transport allowance payment',
      });
      this.audit(actorId, AuditAction.CREATE, id, `Initiated automatic disbursement of ₦${Number(request.approvedAmount).toLocaleString()}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('[TransportService] Failed to initiate disbursement:', error);
      throw new Error(`Failed to initiate Paystack disbursement: ${errorMessage}`);
    }
    
    // Update status to PAID only after successful disbursement
    const result = await this.prisma.transportRequest.update({
      where: { id },
      data: {
        status: TransportRequestStatus.PAID,
        paidById: actorId,
        paidAt: new Date(),
      },
    });
    
    this.audit(actorId, AuditAction.UPDATE, id, 'Marked transport request as paid');
    
    return result;
  }
  private async find(id: string) { const request = await this.prisma.transportRequest.findUnique({ where: { id } }); if (!request) throw new ResourceNotFoundException('Transport request', id); return request; }
  private audit(userId: string, action: AuditAction, entityId: string, description: string) { this.events.emit('audit.log', { userId, action, module: 'transport', entityId, entityType: 'TransportRequest', description, isSuccess: true }); }
}
