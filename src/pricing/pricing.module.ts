import { forwardRef, Module } from '@nestjs/common';
import { PricingController } from './pricing.controller';
import { PricingService } from './pricing.service';
import { DatabaseModule } from '@/database/database.module';
import { CompanyModule } from '@/company/company.module';
import { AuthModule } from '@/auth/auth.module';
import { FacilityModule } from '@/facility/facility.module';
import { PermissionModule } from '@/permission/permission.module';
import { UserModule } from '@/user/user.module';

@Module({
  imports: [
    forwardRef(() => DatabaseModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => AuthModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => UserModule),
  ],
  controllers: [PricingController],
  providers: [PricingService],
  exports: [PricingService],
})
export class PricingModule {}
