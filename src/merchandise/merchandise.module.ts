import { forwardRef, Module } from '@nestjs/common';
import { DatabaseModule } from '@/database/database.module';
import { AuthModule } from '@/auth/auth.module';
import { PermissionModule } from '@/permission/permission.module';
import { UserModule } from '@/user/user.module';
import { PricingModule } from '@/pricing/pricing.module';
import { FacilityModule } from '@/facility/facility.module';
import { PackageModule } from '@/package/package.module';
import { UnitModule } from '@/unit/unit.module';
import { MerchandiseController } from './merchandise.controller';
import { MerchandiseService } from './merchandise.service';
import { FilterModule } from '@/filter/filter.module';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { InsuranceModule } from '@/insurance/insurance.module';
import { CompanyModule } from '@/company/company.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { TenantModule } from '@/tenant/tenant.module';
import { RentalModule } from '@/rental/rental.module';

@Module({
  imports: [
    forwardRef(() => DatabaseModule),
    forwardRef(() => AuthModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => UserModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => PricingModule),
    forwardRef(() => InsuranceModule),
    forwardRef(() => DataHandlerModule),
    forwardRef(() => UnitModule),
    forwardRef(() => FilterModule),
    forwardRef(() => PackageModule),
    forwardRef(() => InsuranceModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => TenantModule),
    forwardRef(() => RentalModule),
  ],
  controllers: [MerchandiseController],
  providers: [MerchandiseService],
  exports: [MerchandiseService],
})
export class MerchandiseModule {}
