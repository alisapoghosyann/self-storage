import { Module, OnModuleInit, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { CompanyModule } from './company/company.module';
import { FacilityModule } from './facility/facility.module';
import { PermissionModule } from './permission/permission.module';
import { UnitModule } from './unit/unit.module';
import { UserModule } from './user/user.module';
import configs from './config';
import { SeederService } from './seeders/auth-seeder.service';
import { MailModule } from './mail/mail.module';
import { AuthModule } from './auth/auth.module';
import { DataHandlerModule } from './data-handler/data-handler.module';
import { SeedersModule } from './seeders/seeders.module';
import { DatabaseService } from './database/database.service';
import { FilterModule } from './filter/filter.module';
import { PackageModule } from './package/package.module';
import { PricingModule } from './pricing/pricing.module';
import { TenantModule } from './tenant/tenant.module';
import { RentalModule } from './rental/rental.module';
import { InsuranceModule } from './insurance/insurance.module';
import { MerchandiseModule } from './merchandise/merchandise.module';
import { AppController } from './app.controller';
import { PersonalInformationModule } from './personal-information/personal-information.module';
import { StripeModule } from './stripe/stripe.module';
import { TwilioModule } from './twilio/twilio.module';
import { AnvilModule } from './anvil/anvil.module';
import { WebsiteModule } from './website/website.module';
import { InvoiceModule } from './invoice/invoice.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { FeeModule } from './fee/fee.module';
import { TaxModule } from './tax/tax.module';
import { WsModule } from './ws/ws.module';
import { ScheduleModule } from '@nestjs/schedule';
import { TasksService } from './common';
import { TemplateModule } from './template/template.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'production' ? '.env.prod' : '.env.local',
      load: [configs],
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'wwwroot'),
      serveRoot: '/api/wwwroot',
    }),
    forwardRef(() => DatabaseModule),
    forwardRef(() => SeedersModule),
    CompanyModule,
    WsModule,
    forwardRef(() => FacilityModule),
    PermissionModule,
    UnitModule,
    UserModule,
    MailModule,
    AuthModule,
    forwardRef(() => DataHandlerModule),
    UnitModule,
    FilterModule,
    PackageModule,
    PricingModule,
    TenantModule,
    RentalModule,
    InsuranceModule,
    MerchandiseModule,
    PersonalInformationModule,
    StripeModule,
    TwilioModule,
    AnvilModule,
    WebsiteModule,
    InvoiceModule,
    FeeModule,
    TaxModule,
    ScheduleModule.forRoot(),
    TemplateModule,
  ],
  providers: [SeederService, TasksService],
  controllers: [AppController],
})
export class AppModule implements OnModuleInit {
  constructor(
    private readonly seederService: SeederService,
    private readonly databaseService: DatabaseService
  ) {}

  async onModuleInit() {
    await this.seederService.seed();
  }
}
