import { forwardRef, Module } from '@nestjs/common';
import { StripeService } from './stripe.service';
import { StripeController } from './stripe.controller';
import { DatabaseModule } from '@/database/database.module';
import { TenantModule } from '@/tenant/tenant.module';
import { AuthModule } from '@/auth/auth.module';
import { MailModule } from '@/mail/mail.module';
import { TwilioModule } from '@/twilio/twilio.module';
import { InvoiceModule } from '@/invoice/invoice.module';
import { RentalModule } from '@/rental/rental.module';
import { TransactionService } from './transaction.service';
import { TransactionController } from './transaction.controller';
import { WebsiteModule } from '@/website/website.module';

@Module({
  imports: [
    forwardRef(() => DatabaseModule),
    forwardRef(() => TenantModule),
    forwardRef(() => AuthModule),
    forwardRef(() => MailModule),
    forwardRef(() => TwilioModule),
    forwardRef(() => InvoiceModule),
    forwardRef(() => RentalModule),
    forwardRef(() => WebsiteModule),
  ],
  providers: [StripeService, TransactionService],
  controllers: [StripeController, TransactionController],
  exports: [StripeService, TransactionService],
})
export class StripeModule {}
