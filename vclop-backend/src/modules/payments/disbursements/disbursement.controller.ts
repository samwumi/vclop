import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { DisbursementService } from './disbursement.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator';
import { DisbursementEntityType } from '@prisma/client';

@Controller('disbursements')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DisbursementController {
  constructor(private readonly disbursementService: DisbursementService) {}

  /**
   * Get all disbursements with optional filters
   */
  @Get()
  @RequirePermissions('DISBURSEMENTS:VIEW')
  async list(
    @Query('status') status?: string,
    @Query('entityType') entityType?: DisbursementEntityType,
  ) {
    return this.disbursementService.listDisbursements(status, entityType);
  }

  /**
   * Get all pending disbursements (admin)
   */
  @Get('pending')
  @RequirePermissions('DISBURSEMENTS:VIEW')
  async getPending(@Query('entityType') entityType?: DisbursementEntityType) {
    const disbursements = await this.disbursementService.getPendingDisbursements(entityType);
    return {
      success: true,
      data: disbursements,
    };
  }

  /**
   * Get all failed disbursements (admin)
   */
  @Get('failed')
  @RequirePermissions('DISBURSEMENTS:VIEW')
  async getFailed(@Query('entityType') entityType?: DisbursementEntityType) {
    const disbursements = await this.disbursementService.getFailedDisbursements(entityType);
    return {
      success: true,
      data: disbursements,
    };
  }

  /**
   * Get specific disbursement details
   */
  @Get(':id')
  @RequirePermissions('DISBURSEMENTS:VIEW')
  async getOne(@Param('id') id: string) {
    const disbursement = await this.disbursementService.getDisbursement(id);
    return {
      success: true,
      data: disbursement,
    };
  }

  /**
   * Retry failed disbursement
   */
  @Post(':id/retry')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('DISBURSEMENTS:RETRY')
  async retry(@Param('id') id: string) {
    const disbursement = await this.disbursementService.retryDisbursement(id);
    return {
      success: true,
      data: disbursement,
      message: 'Disbursement retry initiated',
    };
  }

  /**
   * Manually sync disbursement status from Paystack
   */
  @Post(':id/sync')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('DISBURSEMENTS:RETRY')
  async syncStatus(@Param('id') id: string) {
    const disbursement = await this.disbursementService.syncDisbursementStatus(id);
    return {
      success: true,
      data: disbursement,
      message: 'Disbursement status synced from Paystack',
    };
  }

  /**
   * Bulk initiate disbursements
   */
  @Post('bulk')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('DISBURSEMENTS:RETRY')
  async bulkInitiate(@Body() dto: { disbursements: Array<{ entityType: DisbursementEntityType; entityId: string }> }) {
    const results = await this.disbursementService.bulkInitiateDisbursements(dto.disbursements);
    return {
      success: true,
      data: results,
      message: `Bulk disbursement initiated: ${results.successful} successful, ${results.failed} failed`,
    };
  }

  /**
   * Get disbursements for specific entity (e.g., all disbursements for a loan)
   */
  @Get('entity/:entityType/:entityId')
  @RequirePermissions('DISBURSEMENTS:VIEW')
  async getForEntity(
    @Param('entityType') entityType: DisbursementEntityType,
    @Param('entityId') entityId: string,
  ) {
    const disbursements = await this.disbursementService.getDisbursementsForEntity(
      entityType,
      entityId,
    );
    return {
      success: true,
      data: disbursements,
    };
  }
}
