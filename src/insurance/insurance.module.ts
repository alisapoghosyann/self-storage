import { forwardRef, Module } from '@nestjs/common';
import { DatabaseModule } from '@/database/database.module';
import { AuthModule } from '@/auth/auth.module';
import { PermissionModule } from '@/permission/permission.module';
import { UserModule } from '@/user/user.module';
import { PricingModule } from '@/pricing/pricing.module';
import { FacilityModule } from '@/facility/facility.module';
import { PackageModule } from '@/package/package.module';
import { UnitModule } from '@/unit/unit.module';
import { InsuranceController } from './insurance.controller';
import { InsuranceService } from './insurance.service';
import { FilterModule } from '@/filter/filter.module';
import { MerchandiseModule } from '@/merchandise/merchandise.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { TenantModule } from '@/tenant/tenant.module';
import { RentalModule } from '@/rental/rental.module';

@Module({
  imports: [
    forwardRef(() => DatabaseModule),
    forwardRef(() => AuthModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => UserModule),
    forwardRef(() => PricingModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => PackageModule),
    forwardRef(() => UnitModule),
    forwardRef(() => FilterModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => MerchandiseModule),
    forwardRef(() => TenantModule),
    forwardRef(() => RentalModule),
  ],
  controllers: [InsuranceController],
  providers: [InsuranceService],
  exports: [InsuranceService],
})
export class InsuranceModule {}
