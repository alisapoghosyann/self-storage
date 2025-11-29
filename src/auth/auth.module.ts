import { UserModule } from '@/user/user.module';
import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ExpirationTimes } from './constants';
import { UserService } from '@/user/user.service';
import { MailModule } from '@/mail/mail.module';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { AccessTokenGuard } from '@/auth/guards/access-token.guard';
import { PermissionService } from '@/permission/permission.service';
import { PermissionModule } from '@/permission/permission.module';
import { CompanyModule } from '@/company/company.module';
import { CompanyService } from '@/company/company.service';
import { DatabaseModule } from '@/database/database.module';
import { UserCompanyService } from '@/user/user-company.service';
import { FacilityModule } from '@/facility/facility.module';
import { FacilityService } from '@/facility/facility.service';
import { PricingModule } from '@/pricing/pricing.module';
import { UnitModule } from '@/unit/unit.module';
import { InsuranceModule } from '@/insurance/insurance.module';
import { MerchandiseModule } from '@/merchandise/merchandise.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { RentalModule } from '@/rental/rental.module';
import { SeedersModule } from '@/seeders/seeders.module';
import { TenantModule } from '@/tenant/tenant.module';
import { PackageModule } from '@/package/package.module';
import { FilterModule } from '@/filter/filter.module';

@Module({
  imports: [
    ConfigModule,
    DataHandlerModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('TOKEN.accessSecret'),
        signOptions: { expiresIn: ExpirationTimes.ACCESS_TOKEN },
      }),
    }),
    MailModule,
    forwardRef(() => PermissionModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => UserModule),
    forwardRef(() => DatabaseModule),
    forwardRef(() => PricingModule),
    forwardRef(() => PackageModule),
    forwardRef(() => UnitModule),
    forwardRef(() => MerchandiseModule),
    forwardRef(() => InsuranceModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => RentalModule),
    forwardRef(() => TenantModule),
    forwardRef(() => SeedersModule),
    forwardRef(() => FilterModule),
  ],
  providers: [
    AuthService,
    AccessTokenGuard,
    PermissionService,
    CompanyService,
    UserService,
    UserCompanyService,
    FacilityService,
  ],
  controllers: [AuthController],
  exports: [JwtModule, AuthService, AccessTokenGuard],
})
export class AuthModule {}
