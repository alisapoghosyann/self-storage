import { forwardRef, Module } from '@nestjs/common';
import { InvoiceController } from './invoice.controller';
import { InvoiceService } from './invoice.service';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { PermissionModule } from '@/permission/permission.module';
import { AuthModule } from '@/auth/auth.module';
import { UserModule } from '@/user/user.module';
import { FacilityModule } from '@/facility/facility.module';
import { DatabaseModule } from '@/database/database.module';
import { CompanyModule } from '@/company/company.module';
import { TenantModule } from '@/tenant/tenant.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { MailModule } from '@/mail/mail.module';
import { RentalModule } from '@/rental/rental.module';
import { StripeModule } from '@/stripe/stripe.module';

@Module({
  imports: [
    forwardRef(() => DataHandlerModule),
    forwardRef(() => AuthModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => UserModule),
    forwardRef(() => DatabaseModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => TenantModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => MailModule),
    forwardRef(() => RentalModule),
    forwardRef(() => StripeModule),
  ],
  controllers: [InvoiceController],
  providers: [InvoiceService],
  exports: [InvoiceService],
})
export class InvoiceModule {}
