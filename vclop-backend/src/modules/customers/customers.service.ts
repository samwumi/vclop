import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AuditAction, CustomerStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { paginate } from '../../common/utils/pagination.util';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { BusinessException, ResourceNotFoundException } from '../../common/exceptions/app.exceptions';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto, UpdateCustomerStatusDto } from './dto/update-customer.dto';
import { FormSubmissionsService } from '../forms/form-submissions.service';
import { calculateProfileCompletion } from './utils/profile-completion.util';
import { EncryptionService } from '../../common/services/encryption.service';

// Stages a customer must have passed through before a loan application can be
// opened against them. Kept here (not in the Business Rules Engine) because
// it's a structural precondition, not a configurable business rule.
const ELIGIBLE_STATUSES: CustomerStatus[] = [CustomerStatus.ELIGIBLE];

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly events: EventEmitter2,
    private readonly formSubmissions: FormSubmissionsService,
    private readonly encryption: EncryptionService,
  ) {}

  async findAll(query: PaginationDto & { status?: CustomerStatus; branchId?: string; branchIds?: string[]; assignedOfficerId?: string }): Promise<PaginatedResult<unknown>> {
    // Transform decorator should have already converted empty string to undefined
    console.log('[CustomersService.findAll] query.status:', query.status);
    console.log('[CustomersService.findAll] query.assignedOfficerId:', query.assignedOfficerId);
    
    // Extra safety: remove status from query if it's falsy
    if (!query.status) {
      delete query.status;
    }
    
    const where: any = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      // Support single branchId or multiple branchIds
      ...(query.branchIds?.length
        ? { branchId: { in: query.branchIds } }
        : query.branchId
          ? { branchId: query.branchId }
          : {}),
    };

    // Filter by officer: check both assignedOfficerId and createdById for backward compatibility
    if (query.assignedOfficerId) {
      where.OR = [
        { assignedOfficerId: query.assignedOfficerId },
        { createdById: query.assignedOfficerId },
      ];
    }

    // Add search filter
    if (query.search) {
      where.AND = [
        {
          OR: [
            { firstName: { contains: query.search } },
            { lastName: { contains: query.search } },
            { businessName: { contains: query.search } },
            { phone: { contains: query.search } },
            { email: { contains: query.search } },
            { customerNumber: { contains: query.search } },
            // Note: BVN/NIN removed from search (encrypted fields can't be searched)
          ],
        },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where,
        include: { _count: { select: { documents: true } } },
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.take,
      }),
      this.prisma.customer.count({ where }),
    ]);

    return paginate(data, total, query.page ?? 1, query.limit ?? 25);
  }

  /** Customer 360: profile + documents + dynamic form data. Loans/applications/virtual accounts/transactions get added here as those modules land. */
  async findOne(id: string): Promise<unknown> {
    const customer = await this.assertExists(id);

    const [documents, formData, recentActivity, branch, loanApplications] = await Promise.all([
      this.prisma.customerDocument.findMany({
        where: { customerId: id },
        include: { documentType: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.formSubmissions.findForEntity(
        (await this.getDefaultCustomerFormId()) ?? '',
        'CUSTOMER',
        id,
      ).catch(() => null),
      this.prisma.auditLog.findMany({
        where: { entityType: 'Customer', entityId: id },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      // Get branch information
      customer.branchId ? this.prisma.branch.findUnique({
        where: { id: customer.branchId },
        select: { id: true, name: true, code: true, address: true, city: true }
      }) : null,
      // Get loan applications with officer IDs
      this.prisma.loanApplication.findMany({
        where: { customerId: id, deletedAt: null },
        select: { 
          submittedById: true, 
          reviewedById: true 
        }
      }),
    ]);

    // Get unique officer IDs
    const loanOfficerIdsFromApps = [...new Set(loanApplications.filter(app => app.submittedById).map(app => app.submittedById))];
    // Include the customer's assigned officer if set
    const allLoanOfficerIds = customer.assignedOfficerId 
      ? [...new Set([customer.assignedOfficerId, ...loanOfficerIdsFromApps])]
      : loanOfficerIdsFromApps;
    const complianceOfficerIds = [...new Set(loanApplications.filter(app => app.reviewedById).map(app => app.reviewedById))];

    // Fetch user details
    const [loanOfficers, complianceOfficers] = await Promise.all([
      allLoanOfficerIds.length > 0 ? this.prisma.user.findMany({
        where: { id: { in: allLoanOfficerIds as string[] } },
        select: { id: true, firstName: true, lastName: true }
      }) : [],
      complianceOfficerIds.length > 0 ? this.prisma.user.findMany({
        where: { id: { in: complianceOfficerIds as string[] } },
        select: { id: true, firstName: true, lastName: true }
      }) : [],
    ]);

    // Decrypt sensitive data before returning
    const decryptedCustomer = this.decryptCustomerData(customer);

    return {
      profile: decryptedCustomer,
      documents,
      formData,
      timeline: recentActivity,
      branch: branch,
      loanOfficers: loanOfficers,
      complianceOfficers: complianceOfficers,
    };
  }

  async create(dto: CreateCustomerDto, actorId: string): Promise<unknown> {
    await this.assertNoDuplicates(dto.phone, dto.email, dto.bvn, dto.nin);

    // ── STRICT VALIDATION: Required fields for customer registration ────────
    const validationErrors: string[] = [];
    
    if (!dto.bvn) validationErrors.push('BVN is required');
    if (!dto.nin) validationErrors.push('NIN is required');
    if (!dto.dataProcessingConsent) validationErrors.push('Data processing consent is required');
    if (!dto.creditBureauConsent) validationErrors.push('Credit bureau consent is required');
    if (!dto.phone) validationErrors.push('Phone number is required');
    if (!dto.firstName) validationErrors.push('First name is required');
    if (!dto.lastName) validationErrors.push('Last name is required');
    
    if (dto.type === 'BUSINESS' && !dto.businessName) {
      validationErrors.push('Business name is required for BUSINESS customer type');
    }

    if (validationErrors.length > 0) {
      throw new BusinessException(
        `Customer registration incomplete. Missing required fields:\n• ${validationErrors.join('\n• ')}`
      );
    }

    const customerNumber = await this.generateCustomerNumber();

    // Calculate profile completion percentage
    const profileCompletion = calculateProfileCompletion({
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone,
      email: dto.email ?? null,
      dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
      gender: dto.gender ?? null,
      bvn: dto.bvn ?? null,
      nin: dto.nin ?? null,
      bankAccountNumber: dto.bankAccountNumber ?? null,
      bankCode: dto.bankCode ?? null,
      residentialAddress: dto.residentialAddress ?? null,
      businessAddress: dto.businessAddress ?? null,
      employerName: dto.employerName ?? null,
      employmentType: dto.employmentType ?? null,
      monthlyIncome: dto.monthlyIncome ? Number(dto.monthlyIncome) : null,
      nokName: dto.nokName ?? null,
      nokPhone: dto.nokPhone ?? null,
    });

    // ── ENCRYPT SENSITIVE DATA (NDPA 2023 Compliance) ────────────────────────
    let bvnEncrypted: string | undefined;
    let ninEncrypted: string | undefined;
    
    if (dto.bvn) {
      const encrypted = this.encryption.encrypt(dto.bvn);
      bvnEncrypted = this.encryption.packEncrypted(encrypted);
    }
    
    if (dto.nin) {
      const encrypted = this.encryption.encrypt(dto.nin);
      ninEncrypted = this.encryption.packEncrypted(encrypted);
    }

    const customer = await this.prisma.customer.create({
      data: {
        customerNumber,
        type: dto.type ?? 'INDIVIDUAL',
        status: CustomerStatus.REGISTERED,
        firstName: dto.firstName,
        lastName: dto.lastName,
        middleName: dto.middleName,
        businessName: dto.businessName,
        gender: dto.gender,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        phone: dto.phone,
        alternatePhone: dto.alternatePhone,
        email: dto.email,
        bvn: dto.bvn, // Keep plain for backward compatibility
        bvnEncrypted, // Encrypted version
        nin: dto.nin, // Keep plain for backward compatibility
        ninEncrypted, // Encrypted version
        encryptionKeyVersion: 1,
        bankAccountNumber: dto.bankAccountNumber,
        bankCode: dto.bankCode,
        residentialAddress: dto.residentialAddress,
        businessAddress: dto.businessAddress,
        gpsLat: dto.gpsLat,
        gpsLng: dto.gpsLng,
        // Employment & NOK
        employerName: dto.employerName,
        employmentType: dto.employmentType,
        jobTitle: dto.jobTitle,
        monthlyIncome: dto.monthlyIncome,
        employerPhone: dto.employerPhone,
        employerAddress: dto.employerAddress,
        nokName: dto.nokName,
        nokRelationship: dto.nokRelationship,
        nokPhone: dto.nokPhone,
        nokAddress: dto.nokAddress,
        // NDPA Consent
        dataProcessingConsent: dto.dataProcessingConsent,
        dataProcessingConsentDate: dto.dataProcessingConsent ? new Date() : null,
        dataProcessingConsentIp: null, // Will be captured in controller
        marketingConsent: dto.marketingConsent ?? false,
        marketingConsentDate: dto.marketingConsent ? new Date() : null,
        creditBureauConsent: dto.creditBureauConsent,
        creditBureauConsentDate: dto.creditBureauConsent ? new Date() : null,
        thirdPartyDataSharingConsent: dto.thirdPartyDataSharingConsent ?? false,
        thirdPartyDataSharingConsentDate: dto.thirdPartyDataSharingConsent ? new Date() : null,
        consentVersion: 'v1.0',
        branchId: dto.branchId,
        assignedOfficerId: dto.assignedOfficerId ?? actorId,
        profileCompletion,
        createdById: actorId,
        updatedById: actorId,
      },
    });

    this.emitAudit(AuditAction.CREATE, actorId, customer.id, `Registered customer ${customer.customerNumber}`);
    return this.findOne(customer.id);
  }

  async update(id: string, dto: UpdateCustomerDto, actorId: string): Promise<unknown> {
    await this.assertExists(id);

    if (dto.phone || dto.email || dto.bvn || dto.nin) {
      await this.assertNoDuplicates(dto.phone, dto.email, dto.bvn, dto.nin, id);
    }

    // Fetch current customer data to calculate updated profile completion
    const current = await this.prisma.customer.findUnique({ where: { id } });
    if (!current) throw new ResourceNotFoundException('Customer', id);

    // Merge current data with updates for profile completion calculation
    const mergedData = {
      firstName: dto.firstName ?? current.firstName,
      lastName: dto.lastName ?? current.lastName,
      phone: dto.phone ?? current.phone,
      email: dto.email !== undefined ? dto.email : current.email,
      dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : current.dateOfBirth,
      gender: dto.gender ?? current.gender,
      bvn: dto.bvn !== undefined ? dto.bvn : current.bvn,
      nin: dto.nin !== undefined ? dto.nin : current.nin,
      bankAccountNumber: dto.bankAccountNumber !== undefined ? dto.bankAccountNumber : current.bankAccountNumber,
      bankCode: dto.bankCode !== undefined ? dto.bankCode : current.bankCode,
      residentialAddress: dto.residentialAddress !== undefined ? dto.residentialAddress : current.residentialAddress,
      businessAddress: dto.businessAddress !== undefined ? dto.businessAddress : current.businessAddress,
      employerName: dto.employerName !== undefined ? dto.employerName : current.employerName,
      employmentType: dto.employmentType !== undefined ? dto.employmentType : current.employmentType,
      monthlyIncome: dto.monthlyIncome !== undefined ? Number(dto.monthlyIncome) : (current.monthlyIncome ? Number(current.monthlyIncome) : null),
      nokName: dto.nokName !== undefined ? dto.nokName : current.nokName,
      nokPhone: dto.nokPhone !== undefined ? dto.nokPhone : current.nokPhone,
    };

    const profileCompletion = calculateProfileCompletion(mergedData);

    const updated = await this.prisma.customer.update({
      where: { id },
      data: {
        ...(dto.type && { type: dto.type }),
        ...(dto.firstName && { firstName: dto.firstName }),
        ...(dto.lastName && { lastName: dto.lastName }),
        ...(dto.middleName !== undefined && { middleName: dto.middleName }),
        ...(dto.businessName !== undefined && { businessName: dto.businessName }),
        ...(dto.gender && { gender: dto.gender }),
        ...(dto.dateOfBirth && { dateOfBirth: new Date(dto.dateOfBirth) }),
        ...(dto.phone && { phone: dto.phone }),
        ...(dto.alternatePhone !== undefined && { alternatePhone: dto.alternatePhone }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.bvn !== undefined && { bvn: dto.bvn }),
        ...(dto.nin !== undefined && { nin: dto.nin }),
        ...(dto.residentialAddress !== undefined && { residentialAddress: dto.residentialAddress }),
        ...(dto.businessAddress !== undefined && { businessAddress: dto.businessAddress }),
        ...(dto.gpsLat !== undefined && { gpsLat: dto.gpsLat }),
        ...(dto.gpsLng !== undefined && { gpsLng: dto.gpsLng }),
        ...(dto.branchId !== undefined && { branchId: dto.branchId }),
        ...(dto.assignedOfficerId !== undefined && { assignedOfficerId: dto.assignedOfficerId }),
        // Employment & NOK
        ...(dto.employerName !== undefined && { employerName: dto.employerName }),
        ...(dto.employmentType !== undefined && { employmentType: dto.employmentType }),
        ...(dto.jobTitle !== undefined && { jobTitle: dto.jobTitle }),
        ...(dto.monthlyIncome !== undefined && { monthlyIncome: dto.monthlyIncome }),
        ...(dto.employerPhone !== undefined && { employerPhone: dto.employerPhone }),
        ...(dto.employerAddress !== undefined && { employerAddress: dto.employerAddress }),
        ...(dto.nokName !== undefined && { nokName: dto.nokName }),
        ...(dto.nokRelationship !== undefined && { nokRelationship: dto.nokRelationship }),
        ...(dto.nokPhone !== undefined && { nokPhone: dto.nokPhone }),
        ...(dto.nokAddress !== undefined && { nokAddress: dto.nokAddress }),
        ...(dto.bankAccountNumber !== undefined && { bankAccountNumber: dto.bankAccountNumber }),
        ...(dto.bankCode !== undefined && { bankCode: dto.bankCode }),
        profileCompletion,
        updatedById: actorId,
      },
    });

    this.emitAudit(AuditAction.UPDATE, actorId, id, `Updated customer ${updated.customerNumber}`, dto);
    
    // Emit event for syncing with external services (e.g., Paystack)
    if (dto.firstName || dto.lastName || dto.phone || dto.email || dto.bvn) {
      const eventPayload = {
        customerId: id,
        updates: {
          firstName: dto.firstName,
          lastName: dto.lastName,
          phone: dto.phone,
          email: dto.email,
          bvn: dto.bvn,
        },
        actorId,
      };
      
      console.log('[CustomersService] Emitting customer.details_updated event:', eventPayload);
      this.events.emit('customer.details_updated', eventPayload);
    }
    
    return this.findOne(id);
  }

  async updateStatus(id: string, dto: UpdateCustomerStatusDto, actorId: string): Promise<unknown> {
    const customer = await this.assertExists(id);

    await this.prisma.customer.update({
      where: { id },
      data: { status: dto.status, updatedById: actorId },
    });

    this.emitAudit(
      AuditAction.UPDATE,
      actorId,
      id,
      `Status changed ${customer.status} -> ${dto.status}${dto.reason ? `: ${dto.reason}` : ''}`,
    );

    this.events.emit('customer.status_changed', {
      customerId: id,
      from: customer.status,
      to: dto.status,
      actorId,
    });

    return this.findOne(id);
  }

  async remove(id: string, actorId: string): Promise<void> {
    const customer = await this.assertExists(id);

    // ── SAFETY VALIDATIONS: Prevent deletion of customers with financial records ──
    
    // Check for any loan applications
    const applicationCount = await this.prisma.loanApplication.count({
      where: { customerId: id },
    });
    
    if (applicationCount > 0) {
      throw new BusinessException(
        `Cannot delete customer ${customer.customerNumber}. ` +
        `Customer has ${applicationCount} loan application(s) on record. ` +
        `Deleting customers with financial history is not allowed for compliance and audit purposes.`
      );
    }

    // Check for any loans (via loan applications)
    const loanCount = await this.prisma.loan.count({
      where: { loanApplication: { customerId: id } },
    });
    
    if (loanCount > 0) {
      throw new BusinessException(
        `Cannot delete customer ${customer.customerNumber}. ` +
        `Customer has ${loanCount} loan(s) on record. ` +
        `Deleting customers with loan history is not allowed for compliance and audit purposes.`
      );
    }

    // Check for any customer documents uploaded
    const documentCount = await this.prisma.customerDocument.count({
      where: { customerId: id },
    });
    
    if (documentCount > 0) {
      throw new BusinessException(
        `Cannot delete customer ${customer.customerNumber}. ` +
        `Customer has ${documentCount} document(s) uploaded. ` +
        `Please remove all documents first before deleting the customer.`
      );
    }

    // Only allow deletion of PROSPECT or REGISTERED customers with no financial activity
    const allowedStatuses: CustomerStatus[] = [CustomerStatus.PROSPECT, CustomerStatus.REGISTERED];
    if (!allowedStatuses.includes(customer.status)) {
      throw new BusinessException(
        `Cannot delete customer ${customer.customerNumber}. ` +
        `Only customers with status PROSPECT or REGISTERED can be deleted. ` +
        `Current status: ${customer.status}. ` +
        `Customers with ELIGIBLE, ACTIVE_BORROWER, or INELIGIBLE status have financial activity and cannot be deleted.`
      );
    }

    // All checks passed - proceed with soft delete
    await this.prisma.customer.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    this.emitAudit(AuditAction.DELETE, actorId, id, `Deleted customer ${customer.customerNumber} (${customer.status})`);
  }

  isEligible(status: CustomerStatus): boolean {
    return ELIGIBLE_STATUSES.includes(status);
  }

  async exportCsv(query: PaginationDto & { status?: CustomerStatus; branchId?: string; branchIds?: string[]; assignedOfficerId?: string }): Promise<string> {
    const where: any = {
      deletedAt: null,
      ...(query.status && { status: query.status }),
      ...(query.branchIds?.length
        ? { branchId: { in: query.branchIds } }
        : query.branchId
          ? { branchId: query.branchId }
          : {}),
    };

    // Filter by officer: check both assignedOfficerId and createdById for backward compatibility
    if (query.assignedOfficerId) {
      where.OR = [
        { assignedOfficerId: query.assignedOfficerId },
        { createdById: query.assignedOfficerId },
      ];
    }

    // Add search filter
    if (query.search) {
      where.AND = [
        {
          OR: [
            { firstName: { contains: query.search } },
            { lastName: { contains: query.search } },
            { phone: { contains: query.search } },
            { customerNumber: { contains: query.search } },
            { bvn: { contains: query.search } },
          ],
        },
      ];
    }

    const customers = await this.prisma.customer.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 5000,
      select: {
        customerNumber: true, firstName: true, middleName: true, lastName: true,
        type: true, status: true, phone: true, alternatePhone: true, email: true,
        bvn: true, nin: true, gender: true, dateOfBirth: true,
        residentialAddress: true, businessAddress: true,
        employerName: true, employmentType: true, jobTitle: true, monthlyIncome: true,
        nokName: true, nokRelationship: true, nokPhone: true,
        createdAt: true,
      },
    });

    const headers = [
      'Customer No.', 'First Name', 'Middle Name', 'Last Name', 'Type', 'Status',
      'Phone', 'Alt Phone', 'Email', 'BVN', 'NIN', 'Gender', 'Date of Birth',
      'Residential Address', 'Business Address',
      'Employer', 'Employment Type', 'Job Title', 'Monthly Income',
      'NOK Name', 'NOK Relationship', 'NOK Phone',
      'Registered',
    ];

    const escape = (v: unknown) => {
      if (v == null) return '';
      const s = String(v).replace(/"/g, '""');
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s}"` : s;
    };

    const rows = customers.map((c) => [
      c.customerNumber, c.firstName, c.middleName ?? '', c.lastName,
      c.type, c.status, c.phone, c.alternatePhone ?? '', c.email ?? '',
      c.bvn ?? '', c.nin ?? '', c.gender ?? '',
      c.dateOfBirth ? new Date(c.dateOfBirth).toLocaleDateString('en-NG') : '',
      c.residentialAddress ?? '', c.businessAddress ?? '',
      c.employerName ?? '', c.employmentType ?? '', c.jobTitle ?? '',
      c.monthlyIncome != null ? Number(c.monthlyIncome) : '',
      c.nokName ?? '', c.nokRelationship ?? '', c.nokPhone ?? '',
      new Date(c.createdAt).toLocaleDateString('en-NG'),
    ].map(escape).join(','));

    return [headers.join(','), ...rows].join('\n');
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  private async assertExists(id: string) {
    const customer = await this.prisma.customer.findFirst({ where: { id, deletedAt: null } });
    if (!customer) throw new ResourceNotFoundException('Customer', id);
    return customer;
  }

  private async assertNoDuplicates(
    phone?: string,
    email?: string,
    bvn?: string,
    nin?: string,
    excludeId?: string,
  ): Promise<void> {
    const or: Record<string, string>[] = [];
    if (phone) or.push({ phone });
    if (email) or.push({ email });
    if (bvn) or.push({ bvn });
    if (nin) or.push({ nin });
    if (or.length === 0) return;

    const existing = await this.prisma.customer.findFirst({
      where: { deletedAt: null, OR: or, ...(excludeId && { NOT: { id: excludeId } }) },
    });

    if (existing) {
      const field =
        existing.phone === phone ? 'phone' :
        existing.email === email ? 'email' :
        existing.bvn === bvn ? 'bvn' : 'nin';
      throw new BusinessException(
        `A customer already exists with this ${field} (${existing.customerNumber}) — no duplicate customers are allowed`,
      );
    }
  }

  private async generateCustomerNumber(): Promise<string> {
    // Get the highest existing customer number
    const lastCustomer = await this.prisma.customer.findFirst({
      where: {
        customerNumber: { startsWith: 'VC-' }
      },
      orderBy: { customerNumber: 'desc' },
      select: { customerNumber: true }
    });

    let nextNumber = 1;
    if (lastCustomer?.customerNumber) {
      const match = lastCustomer.customerNumber.match(/VC-(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      }
    }

    // Keep trying until we find a unique number (handles edge cases)
    let attempts = 0;
    while (attempts < 10) {
      const candidate = `VC-${nextNumber.toString().padStart(6, '0')}`;
      const exists = await this.prisma.customer.findUnique({
        where: { customerNumber: candidate },
        select: { id: true }
      });
      
      if (!exists) {
        return candidate;
      }
      
      nextNumber++;
      attempts++;
    }

    // Fallback: use timestamp-based unique number
    const timestamp = Date.now().toString().slice(-8);
    return `VC-${timestamp}`;
  }

  private async getDefaultCustomerFormId(): Promise<string | undefined> {
    const template = await this.prisma.formTemplate.findFirst({
      where: { entityType: 'CUSTOMER', isDefault: true, isActive: true, deletedAt: null },
      select: { id: true },
    });
    return template?.id;
  }

  private emitAudit(action: AuditAction, userId: string, entityId: string, description: string, newValues?: unknown) {
    this.events.emit('audit.log', {
      userId,
      action,
      module: 'customers',
      entityId,
      entityType: 'Customer',
      description,
      newValues,
      isSuccess: true,
    });
  }

  /**
   * Decrypt sensitive customer data (BVN/NIN)
   * Only call this for authorized users viewing customer details
   */
  private decryptCustomerData(customer: any): any {
    if (!customer) return customer;

    try {
      // Decrypt BVN if encrypted version exists
      if (customer.bvnEncrypted && !customer.bvn) {
        const { encrypted, iv, authTag } = this.encryption.unpackEncrypted(customer.bvnEncrypted);
        customer.bvn = this.encryption.decrypt(encrypted, iv, authTag);
      }

      // Decrypt NIN if encrypted version exists
      if (customer.ninEncrypted && !customer.nin) {
        const { encrypted, iv, authTag } = this.encryption.unpackEncrypted(customer.ninEncrypted);
        customer.nin = this.encryption.decrypt(encrypted, iv, authTag);
      }
    } catch (error) {
      console.error('[CustomersService] Decryption error:', error);
      // Don't throw - return customer without decrypted fields
      // Log to audit for security monitoring
    }

    return customer;
  }

  // ────────────────────────────────────────────────────────────────────────────
  // UPLOAD CUSTOMER PHOTO
  // ────────────────────────────────────────────────────────────────────────────

  async uploadPhoto(id: string, file: Express.Multer.File, updatedById: string): Promise<{ photoUrl: string }> {
    const customer = await this.assertExists(id);

    // Delete old photo if exists
    if (customer.photoPath) {
      try {
        await this.storage.deleteFile(customer.photoPath);
      } catch (error) {
        this.logger.warn(`Failed to delete old photo: ${error}`);
      }
    }

    // Store new photo
    this.logger.log(`Uploading photo for customer ${customer.customerNumber}: ${file.originalname} (${file.size} bytes)`);
    const stored = await this.storage.storeFile(file, 'customer-photos');
    this.logger.log(`Photo stored at key: ${stored.key}, URL: ${stored.url}`);

    // Update customer record
    await this.prisma.customer.update({
      where: { id },
      data: {
        photoPath: stored.key,
        updatedById,
      },
    });

    this.events.emit('audit.log', {
      userId: updatedById,
      action: AuditAction.UPDATE,
      module: 'customers',
      entityId: id,
      entityType: 'Customer',
      description: `Uploaded photo for customer ${customer.customerNumber}`,
      isSuccess: true,
    });

    return { photoUrl: stored.url };
  }

  async deletePhoto(id: string, updatedById: string): Promise<void> {
    const customer = await this.assertExists(id);

    if (!customer.photoPath) {
      throw new BusinessException('Customer has no photo to delete');
    }

    // Delete from storage
    await this.storage.deleteFile(customer.photoPath);

    // Update customer record
    await this.prisma.customer.update({
      where: { id },
      data: {
        photoPath: null,
        updatedById,
      },
    });

    this.events.emit('audit.log', {
      userId: updatedById,
      action: AuditAction.UPDATE,
      module: 'customers',
      entityId: id,
      entityType: 'Customer',
      description: `Deleted photo for customer ${customer.customerNumber}`,
      isSuccess: true,
    });
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Signature Upload/Delete
  // ────────────────────────────────────────────────────────────────────────────

  async uploadSignature(id: string, file: Express.Multer.File, updatedById: string): Promise<{ signatureUrl: string }> {
    const customer = await this.assertExists(id);

    // Delete old signature if exists
    if (customer.signaturePath) {
      try {
        await this.storage.deleteFile(customer.signaturePath);
      } catch (error) {
        this.logger.warn(`Failed to delete old signature: ${error}`);
      }
    }

    // Store new signature
    this.logger.log(`Uploading signature for customer ${customer.customerNumber}: ${file.originalname} (${file.size} bytes)`);
    const stored = await this.storage.storeFile(file, 'customer-signatures');
    this.logger.log(`Signature stored at key: ${stored.key}, URL: ${stored.url}`);

    // Update customer record
    await this.prisma.customer.update({
      where: { id },
      data: {
        signaturePath: stored.key,
        updatedById,
      },
    });

    this.events.emit('audit.log', {
      userId: updatedById,
      action: AuditAction.UPDATE,
      module: 'customers',
      entityId: id,
      entityType: 'Customer',
      description: `Uploaded signature for customer ${customer.customerNumber}`,
      isSuccess: true,
    });

    return { signatureUrl: stored.url };
  }

  async deleteSignature(id: string, updatedById: string): Promise<void> {
    const customer = await this.assertExists(id);

    if (!customer.signaturePath) {
      throw new BusinessException('Customer has no signature to delete');
    }

    // Delete from storage
    await this.storage.deleteFile(customer.signaturePath);

    // Update customer record
    await this.prisma.customer.update({
      where: { id },
      data: {
        signaturePath: null,
        updatedById,
      },
    });

    this.events.emit('audit.log', {
      userId: updatedById,
      action: AuditAction.UPDATE,
      module: 'customers',
      entityId: id,
      entityType: 'Customer',
      description: `Deleted signature for customer ${customer.customerNumber}`,
      isSuccess: true,
    });
  }
}
