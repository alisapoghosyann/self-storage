import { forwardRef, Module } from '@nestjs/common';
import { RentalController } from './rental.controller';
import { RentalService } from './rental.service';
import { TenantModule } from '@/tenant/tenant.module';
import { UnitModule } from '@/unit/unit.module';
import { AuthModule } from '@/auth/auth.module';
import { DatabaseModule } from '@/database/database.module';
import { PermissionModule } from '@/permission/permission.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { UserModule } from '@/user/user.module';
import { FacilityModule } from '@/facility/facility.module';
import { RentalSettingsService } from './rental_settings.service';
import { RentalSettingsController } from './rental_settings.controller';
import { InvoiceModule } from '@/invoice/invoice.module';
import { RentalInvoiceService } from './rental_invoice.service';
import { RentalActionsController } from './rental_actions.controller';
import { RentalActionsService } from './rental_actions.service';
import { StripeModule } from '@/stripe/stripe.module';

@Module({
  imports: [
    forwardRef(() => TenantModule),
    forwardRef(() => UnitModule),
    forwardRef(() => AuthModule),
    forwardRef(() => DatabaseModule),
    forwardRef(() => UserModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => DataHandlerModule),
    forwardRef(() => InvoiceModule),
    forwardRef(() => StripeModule),
  ],
  providers: [
    RentalService,
    RentalSettingsService,
    RentalInvoiceService,
    RentalActionsService,
  ],
  controllers: [
    RentalController,
    RentalSettingsController,
    RentalActionsController,
  ],
  exports: [
    RentalService,
    RentalSettingsService,
    RentalInvoiceService,
    RentalActionsService,
  ],
})
export class RentalModule {}
