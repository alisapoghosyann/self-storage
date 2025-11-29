import { forwardRef, Module } from '@nestjs/common';
import { PermissionController } from './permission.controller';
import { PermissionService } from './permission.service';
import { DatabaseModule } from '@/database/database.module';
import { UserModule } from '@/user/user.module';
import { AuthModule } from '@/auth/auth.module';
import { FacilityModule } from '@/facility/facility.module';
import { CompanyModule } from '@/company/company.module';
import { FacilityService } from '@/facility/facility.service';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { InsuranceModule } from '@/insurance/insurance.module';
import { MerchandiseModule } from '@/merchandise/merchandise.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { TenantModule } from '@/tenant/tenant.module';
import { SeedersModule } from '@/seeders/seeders.module';
import { PricingModule } from '@/pricing/pricing.module';
import { UnitModule } from '@/unit/unit.module';
import { RentalModule } from '@/rental/rental.module';
import { PackageModule } from '@/package/package.module';
import { FilterModule } from '@/filter/filter.module';
import { InvoiceModule } from '@/invoice/invoice.module';

@Module({
  imports: [
    forwardRef(() => AuthModule),
    forwardRef(() => UserModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => DatabaseModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => DataHandlerModule),
    forwardRef(() => InsuranceModule),
    forwardRef(() => MerchandiseModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => TenantModule),
    forwardRef(() => SeedersModule),
    forwardRef(() => PricingModule),
    forwardRef(() => UnitModule),
    forwardRef(() => RentalModule),
    forwardRef(() => PackageModule),
    forwardRef(() => FilterModule),
    forwardRef(() => InvoiceModule),
  ],
  controllers: [PermissionController],
  providers: [PermissionService, FacilityService],
  exports: [PermissionService],
})
export class PermissionModule {}
