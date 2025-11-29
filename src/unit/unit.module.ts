import { forwardRef, Module } from '@nestjs/common';
import { DatabaseModule } from '@/database/database.module';
import { UnitService } from './unit.service';
import { UnitController } from './unit.controller';
import { AuthModule } from '@/auth/auth.module';
import { CompanyModule } from '@/company/company.module';
import { PermissionModule } from '@/permission/permission.module';
import { UserModule } from '@/user/user.module';
import { FacilityModule } from '@/facility/facility.module';
import { UnitSizeService } from './unit-size.service';
import { DimensionsService } from './unit_dimension.service';
import { UnitSizeController } from './unit_size.controller';
import { UnitDimensionsController } from './unit_dimensions.contoller';
import { PricingModule } from '@/pricing/pricing.module';

@Module({
  imports: [
    forwardRef(() => DatabaseModule),
    forwardRef(() => AuthModule),
    forwardRef(() => UserModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => PricingModule),
  ],
  controllers: [UnitController, UnitSizeController, UnitDimensionsController],
  providers: [UnitService, UnitSizeService, DimensionsService],
  exports: [UnitService, UnitSizeService, DimensionsService],
})
export class UnitModule {}
