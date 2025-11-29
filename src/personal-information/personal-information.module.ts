import { forwardRef, Module } from '@nestjs/common';
import { PersonalInformationService } from './personal-information.service';
import { FacilityModule } from '@/facility/facility.module';
import { AuthModule } from '@/auth/auth.module';
import { CompanyModule } from '@/company/company.module';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { DatabaseModule } from '@/database/database.module';
import { InsuranceModule } from '@/insurance/insurance.module';
import { MerchandiseModule } from '@/merchandise/merchandise.module';
import { PermissionModule } from '@/permission/permission.module';
import { UserModule } from '@/user/user.module';
import { SeedersModule } from '@/seeders/seeders.module';

@Module({
  imports: [
    forwardRef(() => DatabaseModule),
    forwardRef(() => AuthModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => UserModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => DataHandlerModule),
    forwardRef(() => InsuranceModule),
    forwardRef(() => MerchandiseModule),
    forwardRef(() => FacilityModule),
    SeedersModule,
  ],
  providers: [PersonalInformationService],
  exports: [PersonalInformationService],
})
export class PersonalInformationModule {}
