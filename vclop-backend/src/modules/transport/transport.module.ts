import { Module } from '@nestjs/common';
import { TransportController } from './transport.controller';
import { TransportService } from './transport.service';
import { PaymentsModule } from '../payments/payments.module';

@Module({ 
  imports: [PaymentsModule],
  controllers: [TransportController], 
  providers: [TransportService] 
})
export class TransportModule {}
