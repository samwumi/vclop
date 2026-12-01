import { Injectable, Logger, HttpException, HttpStatus, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { PaystackService } from '../paystack/paystack.service';
import {
  DisbursementEntityType,
  DisbursementRecipientType,
  DisbursementStatus,
  RecipientOwnerType,
} from '@prisma/client';

export interface InitiateDisbursementDto {
  entityType: DisbursementEntityType;
  entityId: string;
  recipientType: DisbursementRecipientType;
  recipientId: string;
  amount: number;
  purpose: string;
  initiatedById?: string;
  metadata?: any;
}

@Injectable()
export class DisbursementService {
  private readonly logger = new Logger(DisbursementService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly paystackService: PaystackService,
  ) {}

  /**
   * Main entry point: Initiate disbursement for ANY entity type
   */
  async initiateDisbursement(dto: InitiateDisbursementDto) {
    this.logger.log(
      `Initiating disbursement: ${dto.entityType} ${dto.entityId} -> ${dto.recipientType} ${dto.recipientId}`,
    );

    // Get recipient bank details
    const recipientDetails = await this.getRecipientBankDetails(
      dto.recipientType,
      dto.recipientId,
    );

    if (!recipientDetails.accountNumber || !recipientDetails.bankCode) {
      throw new HttpException(
        `${dto.recipientType} bank details are not complete. Please update bank information.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Create disbursement transaction record
    const transaction = await this.prisma.disbursementTransaction.create({
      data: {
        entityType: dto.entityType,
        entityId: dto.entityId,
        recipientType: dto.recipientType,
        recipientId: dto.recipientId,
        recipientName: recipientDetails.name,
        amount: dto.amount,
        purpose: dto.purpose,
        accountNumber: recipientDetails.accountNumber,
        accountName: recipientDetails.accountName,
        bankCode: recipientDetails.bankCode,
        bankName: recipientDetails.bankName,
        status: DisbursementStatus.PENDING,
        initiatedById: dto.initiatedById,
        metadata: dto.metadata,
      },
    });

    this.logger.log(`Created disbursement transaction: ${transaction.id}`);

    // Try to process immediately
    try {
      await this.processDisbursement(transaction.id);
    } catch (error) {
      this.logger.error(
        `Failed to process disbursement ${transaction.id} immediately`,
        error,
      );
      // Don't throw - transaction is recorded and can be retried
    }

    return transaction;
  }

  /**
   * Process a disbursement (create recipient + initiate transfer)
   */
  async processDisbursement(disbursementId: string) {
    const transaction = await this.prisma.disbursementTransaction.findUnique({
      where: { id: disbursementId },
    });

    if (!transaction) {
      throw new NotFoundException('Disbursement transaction not found');
    }

    if (transaction.status === DisbursementStatus.SUCCESS) {
      this.logger.warn(`Disbursement ${disbursementId} is already successful`);
      return transaction;
    }

    // IDEMPOTENCY CHECK: If already sent to Paystack, check status instead of re-initiating
    if (transaction.paystackTransferCode && transaction.paystackReference) {
      this.logger.log(
        `Disbursement ${disbursementId} already has Paystack transfer ${transaction.paystackTransferCode}. Checking status...`,
      );
      
      try {
        const transfer = await this.paystackService.getTransferStatus(
          transaction.paystackReference,
        );
        
        // Update with current status
        const updated = await this.prisma.disbursementTransaction.update({
          where: { id: disbursementId },
          data: {
            paystackStatus: transfer.status,
            status: this.mapPaystackStatusToDisbursementStatus(transfer.status),
          },
        });
        
        return updated;
      } catch (error) {
        this.logger.error(
          `Failed to check Paystack transfer status for ${transaction.paystackReference}`,
          error,
        );
        // Continue to retry if status check fails
      }
    }

    try {
      // Update status to PROCESSING
      await this.prisma.disbursementTransaction.update({
        where: { id: disbursementId },
        data: { status: DisbursementStatus.PROCESSING },
      });

      // Get or create Paystack recipient
      const recipientCode = await this.getOrCreatePaystackRecipient(
        transaction.recipientType as RecipientOwnerType,
        transaction.recipientId,
        {
          accountNumber: transaction.accountNumber!,
          accountName: transaction.accountName!,
          bankCode: transaction.bankCode!,
          bankName: transaction.bankName,
        },
      );

      // Use disbursement ID as reference for idempotency
      // This ensures retries don't create duplicate payments
      const reference = `VCLOP_DISB_${disbursementId.replace(/-/g, '').substring(0, 20)}`;

      // Initiate transfer
      const transfer = await this.paystackService.initiateTransfer({
        source: 'balance',
        amount: this.paystackService.nairaToKobo(Number(transaction.amount)),
        recipient: recipientCode,
        reason: transaction.purpose || `Disbursement for ${transaction.entityType}`,
        reference,
      });

      // Update transaction with Paystack details
      const updated = await this.prisma.disbursementTransaction.update({
        where: { id: disbursementId },
        data: {
          paystackTransferCode: transfer.transfer_code,
          paystackRecipientCode: recipientCode,
          paystackReference: transfer.reference,
          paystackStatus: transfer.status,
          status: this.mapPaystackStatusToDisbursementStatus(transfer.status),
        },
      });

      this.logger.log(
        `Disbursement ${disbursementId} processed: ${transfer.transfer_code}`,
      );

      return updated;
    } catch (error) {
      this.logger.error(`Failed to process disbursement ${disbursementId}`, error);

      // Update with failure
      await this.prisma.disbursementTransaction.update({
        where: { id: disbursementId },
        data: {
          status: DisbursementStatus.FAILED,
          failureReason: (error as any).message || 'Unknown error',
          retryCount: { increment: 1 },
          lastRetryAt: new Date(),
        },
      });

      throw error;
    }
  }

  /**
   * Get or create Paystack transfer recipient
   */
  private async getOrCreatePaystackRecipient(
    ownerType: RecipientOwnerType,
    ownerId: string,
    bankDetails: {
      accountNumber: string;
      accountName: string;
      bankCode: string;
      bankName?: string | null;
    },
  ): Promise<string> {
    // Check if recipient already exists
    const existing = await this.prisma.paystackTransferRecipient.findUnique({
      where: {
        ownerType_ownerId: {
          ownerType,
          ownerId,
        },
      },
    });

    if (existing && existing.isActive) {
      this.logger.debug(`Using existing recipient: ${existing.recipientCode}`);
      return existing.recipientCode;
    }

    // Verify account first
    const verified = await this.paystackService.verifyAccount(
      bankDetails.accountNumber,
      bankDetails.bankCode,
    );

    // Create new recipient on Paystack
    const recipient = await this.paystackService.createRecipient({
      type: 'nuban',
      name: verified.account_name,
      account_number: bankDetails.accountNumber,
      bank_code: bankDetails.bankCode,
      currency: 'NGN',
      description: `${ownerType} - ${ownerId}`,
    });

    // Save to database
    const saved = await this.prisma.paystackTransferRecipient.upsert({
      where: {
        ownerType_ownerId: {
          ownerType,
          ownerId,
        },
      },
      create: {
        ownerType,
        ownerId,
        recipientCode: recipient.recipient_code,
        accountNumber: bankDetails.accountNumber,
        accountName: verified.account_name,
        bankCode: bankDetails.bankCode,
        bankName: bankDetails.bankName,
        isActive: true,
      },
      update: {
        recipientCode: recipient.recipient_code,
        accountNumber: bankDetails.accountNumber,
        accountName: verified.account_name,
        bankCode: bankDetails.bankCode,
        bankName: bankDetails.bankName,
        isActive: true,
      },
    });

    this.logger.log(`Created recipient: ${saved.recipientCode}`);
    return saved.recipientCode;
  }

  /**
   * Get recipient bank details based on type
   */
  private async getRecipientBankDetails(
    recipientType: DisbursementRecipientType,
    recipientId: string,
  ): Promise<{
    name: string;
    accountNumber: string | null;
    accountName: string | null;
    bankCode: string | null;
    bankName: string | null;
  }> {
    if (recipientType === DisbursementRecipientType.CUSTOMER) {
      // Customers are stored in users table, NOT customer table
      const user = await this.prisma.user.findUnique({
        where: { id: recipientId },
      });

      if (!user) {
        throw new NotFoundException('Customer not found');
      }

      return {
        name: `${user.firstName} ${user.lastName}`,
        accountNumber: user.bankAccountNumber,
        accountName: user.bankAccountNumber, // Will be verified by Paystack
        bankCode: user.bankCode,
        bankName: user.bankName,
      };
    }

    if (recipientType === DisbursementRecipientType.EMPLOYEE) {
      const user = await this.prisma.user.findUnique({
        where: { id: recipientId },
      });

      if (!user) {
        throw new NotFoundException('Employee not found');
      }

      return {
        name: `${user.firstName} ${user.lastName}`,
        accountNumber: user.bankAccountNumber,
        accountName: user.bankAccountNumber, // Will be verified by Paystack
        bankCode: user.bankCode,
        bankName: user.bankName,
      };
    }

    throw new HttpException(
      `Recipient type ${recipientType} not yet implemented`,
      HttpStatus.NOT_IMPLEMENTED,
    );
  }

  /**
   * Handle webhook event from Paystack
   */
  async handleWebhookEvent(event: any) {
    this.logger.log(`Processing webhook event: ${event.event}`);

    if (event.event === 'transfer.success' || event.event === 'transfer.failed' || event.event === 'transfer.reversed') {
      const reference = event.data.reference;

      const transaction = await this.prisma.disbursementTransaction.findUnique({
        where: { paystackReference: reference },
      });

      if (!transaction) {
        this.logger.warn(`No transaction found for reference: ${reference}`);
        return;
      }

      const newStatus = this.mapPaystackStatusToDisbursementStatus(event.data.status);

      await this.prisma.disbursementTransaction.update({
        where: { id: transaction.id },
        data: {
          status: newStatus,
          paystackStatus: event.data.status,
          completedAt: newStatus === DisbursementStatus.SUCCESS ? new Date() : transaction.completedAt,
          failureReason: event.data.status === 'failed' ? event.data.reason : transaction.failureReason,
        },
      });

      this.logger.log(
        `Updated transaction ${transaction.id} to ${newStatus}`,
      );

      // Update related entity status
      await this.updateEntityDisbursementStatus(
        transaction.entityType,
        transaction.entityId,
        transaction.id,
        newStatus,
      );
    }
  }

  /**
   * Update entity (loan, transport, etc.) disbursement status
   */
  private async updateEntityDisbursementStatus(
    entityType: DisbursementEntityType,
    entityId: string,
    transactionId: string,
    status: DisbursementStatus,
  ) {
    if (entityType === DisbursementEntityType.LOAN) {
      await this.prisma.loanApplication.update({
        where: { id: entityId },
        data: {
          disbursementTransactionId: transactionId,
          disbursementStatus: status,
        },
      });
    }

    if (entityType === DisbursementEntityType.TRANSPORT) {
      await this.prisma.transportRequest.update({
        where: { id: entityId },
        data: {
          disbursementTransactionId: transactionId,
          reimbursementStatus: status,
        },
      });
    }

    // Add more entity types as needed
  }

  /**
   * Retry failed disbursement
   */
  async retryDisbursement(disbursementId: string) {
    const transaction = await this.prisma.disbursementTransaction.findUnique({
      where: { id: disbursementId },
    });

    if (!transaction) {
      throw new NotFoundException('Disbursement not found');
    }

    if (transaction.status === DisbursementStatus.SUCCESS) {
      throw new HttpException(
        'Cannot retry successful disbursement',
        HttpStatus.BAD_REQUEST,
      );
    }

    this.logger.log(`Retrying disbursement ${disbursementId}`);
    return this.processDisbursement(disbursementId);
  }

  /**
   * Manually sync disbursement status from Paystack
   */
  async syncDisbursementStatus(disbursementId: string) {
    const transaction = await this.prisma.disbursementTransaction.findUnique({
      where: { id: disbursementId },
    });

    if (!transaction) {
      throw new NotFoundException('Disbursement not found');
    }

    if (!transaction.paystackTransferCode) {
      throw new HttpException(
        'No Paystack transfer code found for this disbursement',
        HttpStatus.BAD_REQUEST,
      );
    }

    this.logger.log(`Syncing status for disbursement ${disbursementId} from Paystack`);

    // Fetch transfer status from Paystack
    const transferStatus = await this.paystackService.verifyTransfer(transaction.paystackTransferCode);
    
    // Map Paystack status to our status
    const newStatus = this.mapPaystackStatusToDisbursementStatus(transferStatus.status);

    // Update transaction
    const updated = await this.prisma.disbursementTransaction.update({
      where: { id: disbursementId },
      data: {
        status: newStatus,
        paystackStatus: transferStatus.status,
        completedAt: newStatus === DisbursementStatus.SUCCESS ? new Date() : transaction.completedAt,
        failureReason: transferStatus.status === 'failed' ? (transferStatus.failure_reason || transferStatus.reason) : transaction.failureReason,
      },
    });

    // Update related entity status
    await this.updateEntityDisbursementStatus(
      transaction.entityType,
      transaction.entityId,
      transaction.id,
      newStatus,
    );

    this.logger.log(`Synced disbursement ${disbursementId} to status: ${newStatus}`);
    return updated;
  }

  /**
   * Bulk initiate disbursements for multiple entities
   */
  async bulkInitiateDisbursements(
    items: Array<{ entityType: DisbursementEntityType; entityId: string }>,
  ) {
    const results = {
      successful: 0,
      failed: 0,
      errors: [] as Array<{ entityType: string; entityId: string; error: string }>,
    };

    for (const item of items) {
      try {
        // Get entity details based on type
        let recipientId: string;
        let recipientType: DisbursementRecipientType;
        let amount: number;
        let purpose: string;

        if (item.entityType === DisbursementEntityType.TRANSPORT) {
          const transport = await this.prisma.transportRequest.findUnique({
            where: { id: item.entityId },
          });

          if (!transport || transport.status !== 'APPROVED' || !transport.approvedAmount) {
            throw new Error('Transport request not approved or missing amount');
          }

          recipientId = transport.requestedById;
          recipientType = DisbursementRecipientType.EMPLOYEE;
          amount = Number(transport.approvedAmount);
          purpose = transport.purpose || 'Transport allowance';
        } else if (item.entityType === DisbursementEntityType.LOAN) {
          const loan = await this.prisma.loanApplication.findUnique({
            where: { id: item.entityId },
          });

          if (!loan || loan.status !== 'APPROVED' || !loan.requestedAmount) {
            throw new Error('Loan not approved or missing amount');
          }

          recipientId = loan.customerId;
          recipientType = DisbursementRecipientType.CUSTOMER;
          amount = Number(loan.requestedAmount);
          purpose = `Loan disbursement - ${loan.id}`;
        } else {
          throw new Error(`Unsupported entity type: ${item.entityType}`);
        }

        // Check if disbursement already exists
        const existing = await this.prisma.disbursementTransaction.findFirst({
          where: {
            entityType: item.entityType,
            entityId: item.entityId,
          },
        });

        if (existing) {
          throw new Error('Disbursement already exists');
        }

        // Initiate disbursement
        await this.initiateDisbursement({
          entityType: item.entityType,
          entityId: item.entityId,
          recipientType,
          recipientId,
          amount,
          purpose,
        });

        results.successful++;
        this.logger.log(`Bulk disbursement successful: ${item.entityType} ${item.entityId}`);
      } catch (error) {
        results.failed++;
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        results.errors.push({
          entityType: item.entityType,
          entityId: item.entityId,
          error: errorMessage,
        });
        this.logger.error(`Bulk disbursement failed: ${item.entityType} ${item.entityId}`, error);
      }
    }

    return results;
  }

  /**
   * List all disbursements with optional filters
   */
  async listDisbursements(status?: string, entityType?: DisbursementEntityType) {
    const where: any = {};
    
    if (status) {
      where.status = status as DisbursementStatus;
    }
    
    if (entityType) {
      where.entityType = entityType;
    }
    
    return this.prisma.disbursementTransaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  /**
   * Get pending disbursements
   */
  async getPendingDisbursements(entityType?: DisbursementEntityType) {
    return this.prisma.disbursementTransaction.findMany({
      where: {
        status: { in: [DisbursementStatus.PENDING, DisbursementStatus.PROCESSING] },
        entityType,
      },
      orderBy: { initiatedAt: 'desc' },
      take: 100,
    });
  }

  /**
   * Get failed disbursements
   */
  async getFailedDisbursements(entityType?: DisbursementEntityType) {
    return this.prisma.disbursementTransaction.findMany({
      where: {
        status: DisbursementStatus.FAILED,
        entityType,
      },
      orderBy: { initiatedAt: 'desc' },
      take: 100,
    });
  }

  /**
   * Get disbursement by ID
   */
  async getDisbursement(id: string) {
    const transaction = await this.prisma.disbursementTransaction.findUnique({
      where: { id },
      include: {
        initiatedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (!transaction) {
      throw new NotFoundException('Disbursement not found');
    }

    return transaction;
  }

  /**
   * Get disbursements for specific entity
   */
  async getDisbursementsForEntity(entityType: DisbursementEntityType, entityId: string) {
    return this.prisma.disbursementTransaction.findMany({
      where: {
        entityType,
        entityId,
      },
      orderBy: { initiatedAt: 'desc' },
    });
  }

  /**
   * Map Paystack status to our DisbursementStatus
   */
  private mapPaystackStatusToDisbursementStatus(
    paystackStatus: string,
  ): DisbursementStatus {
    switch (paystackStatus) {
      case 'pending':
      case 'otp':
      case 'queued':
        return DisbursementStatus.PROCESSING;
      case 'success':
        return DisbursementStatus.SUCCESS;
      case 'failed':
        return DisbursementStatus.FAILED;
      case 'reversed':
        return DisbursementStatus.REVERSED;
      default:
        return DisbursementStatus.PENDING;
    }
  }
}
