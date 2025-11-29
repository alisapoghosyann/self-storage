import { forwardRef, Module } from '@nestjs/common';
import { FacilityController } from './facility.controller';
import { FacilityService } from './facility.service';
import { DatabaseModule } from '@/database/database.module';
import { AuthModule } from '@/auth/auth.module';
import { CompanyModule } from '@/company/company.module';
import { UserModule } from '@/user/user.module';
import { PermissionModule } from '@/permission/permission.module';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { InsuranceModule } from '@/insurance/insurance.module';
import { HttpModule } from '@nestjs/axios';
import { AddressService } from './address.service';
import { MerchandiseModule } from '@/merchandise/merchandise.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';

@Module({
  imports: [
    HttpModule,
    forwardRef(() => DatabaseModule),
    forwardRef(() => AuthModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => UserModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => DataHandlerModule),
    forwardRef(() => InsuranceModule),
    forwardRef(() => MerchandiseModule),
    forwardRef(() => PersonalInformationModule),
  ],
  controllers: [FacilityController],
  providers: [FacilityService, AddressService],
  exports: [FacilityService, AddressService],
})
export class FacilityModule {}
