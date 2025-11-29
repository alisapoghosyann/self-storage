import { UserCompanyService } from './user-company.service';
import { forwardRef, Module } from '@nestjs/common';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { MailModule } from '@/mail/mail.module';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '@/auth/auth.module';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { PermissionModule } from '@/permission/permission.module';
import { PermissionService } from '@/permission/permission.service';
import { CompanyModule } from '@/company/company.module';
import { CompanyService } from '@/company/company.service';
import { DatabaseModule } from '@/database/database.module';
import { AuthService } from '@/auth/auth.service';
import { FacilityModule } from '@/facility/facility.module';
import { FacilityService } from '@/facility/facility.service';
import { PricingModule } from '@/pricing/pricing.module';
import { PackageModule } from '@/package/package.module';
import { UnitModule } from '@/unit/unit.module';
import { FilterModule } from '@/filter/filter.module';
import { InsuranceModule } from '@/insurance/insurance.module';
import { SeedersModule } from '@/seeders/seeders.module';
import { MerchandiseModule } from '@/merchandise/merchandise.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { RentalModule } from '@/rental/rental.module';
import { TenantModule } from '@/tenant/tenant.module';
import { WsModule } from '@/ws/ws.module';

@Module({
  imports: [
    forwardRef(() => WsModule),
    MailModule,
    ConfigModule,
    forwardRef(() => AuthModule),
    DataHandlerModule,
    forwardRef(() => PermissionModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => DatabaseModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => PricingModule),
    forwardRef(() => PackageModule),
    forwardRef(() => UnitModule),
    forwardRef(() => FilterModule),
    forwardRef(() => InsuranceModule),
    forwardRef(() => SeedersModule),
    forwardRef(() => MerchandiseModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => RentalModule),
    forwardRef(() => TenantModule),
  ],
  controllers: [UserController],
  providers: [
    UserService,
    UserCompanyService,
    PermissionService,
    CompanyService,
    AuthService,
    FacilityService,
  ],
  exports: [UserService, UserCompanyService],
})
export class UserModule {}
