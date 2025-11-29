import { forwardRef, Module } from '@nestjs/common';
import { WebsiteController } from './website.controller';
import { WebsiteService } from './website.service';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { PermissionModule } from '@/permission/permission.module';
import { AuthModule } from '@/auth/auth.module';
import { UserModule } from '@/user/user.module';
import { FacilityModule } from '@/facility/facility.module';
import { DatabaseModule } from '@/database/database.module';
import { CompanyModule } from '@/company/company.module';
import { TenantModule } from '@/tenant/tenant.module';
import { DeployService } from './deploy.service';
import { HttpModule } from '@nestjs/axios';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { StripeModule } from '@/stripe/stripe.module';

@Module({
  imports: [
    forwardRef(() => DataHandlerModule),
    forwardRef(() => AuthModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => UserModule),
    forwardRef(() => DatabaseModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => TenantModule),
    forwardRef(() => StripeModule),
    forwardRef(() => PersonalInformationModule),
    HttpModule,
  ],
  controllers: [WebsiteController],
  providers: [WebsiteService, DeployService],
  exports: [WebsiteService, DeployService],
})
export class WebsiteModule {}
