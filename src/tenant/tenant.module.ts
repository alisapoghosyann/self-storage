import { ESignatureService } from './e-signature.service';
import { forwardRef, Module } from '@nestjs/common';
import { TenantController } from './tenant.controller';
import { TenantService } from './tenant.service';
import { DatabaseModule } from '@/database/database.module';
import { AuthModule } from '@/auth/auth.module';
import { PermissionModule } from '@/permission/permission.module';
import { UserModule } from '@/user/user.module';
import { CompanyModule } from '@/company/company.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { RentalModule } from '@/rental/rental.module';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { MailModule } from '@/mail/mail.module';
import { TwilioModule } from '@/twilio/twilio.module';
import { AnvilModule } from '@/anvil/anvil.module';
import { WebsiteModule } from '@/website/website.module';
import { FacilityModule } from '@/facility/facility.module';
import { HttpModule } from '@nestjs/axios';
import { ESignatureController } from './e-signature.controller';
import { ConfigModule } from '@nestjs/config';
import { TemplateModule } from '@/template/template.module';

@Module({
  imports: [
    forwardRef(() => DatabaseModule),
    forwardRef(() => AuthModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => UserModule),
    forwardRef(() => CompanyModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => RentalModule),
    forwardRef(() => DataHandlerModule),
    forwardRef(() => MailModule),
    forwardRef(() => TwilioModule),
    forwardRef(() => AnvilModule),
    forwardRef(() => WebsiteModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => ConfigModule),
    forwardRef(() => TemplateModule),
    HttpModule,
  ],

  controllers: [TenantController, ESignatureController],
  providers: [TenantService, ESignatureService],
  exports: [TenantService, ESignatureService],
})
export class TenantModule {}
