import { SequelizeModule } from '@nestjs/sequelize';
import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DatabaseService } from './database.service';
import { PortalUser } from '@/user/entities/portal_users.entity';
import { GlobalCompaniesPortalUsers } from '@/user/entities/global_companies_portal_users.entity';
import { GlobalCompany } from '@/company/entities/global_companies.entity';
import { CompanyModule } from '@/company/company.module';
import { Permission } from '@/permission/entities/permissions.entity';
import { PermissionCategory } from '@/permission/entities/permission_categories.entity';
import { SeedersModule } from '@/seeders/seeders.module';
import { UserFacilityPermission } from '@/permission/entities/user_facility_permissions.entity';
import { PhoneNumbers } from '@/personal-information/entities/phone.entity';
import { AuthModule } from '@/auth/auth.module';
import { CompanyService } from '@/company/company.service';
import { InsuranceModule } from '@/insurance/insurance.module';
import { MerchandiseModule } from '@/merchandise/merchandise.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { UserFacilities } from '@/permission/entities/user_facilities.entity';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { GlobalCompanyWebsites } from '@/company/entities/global_companies_websites.entity';
import { TemplateModule } from '@/template/template.module';

@Module({
  imports: [
    forwardRef(() => CompanyModule),
    forwardRef(() => SeedersModule),
    forwardRef(() => AuthModule),
    forwardRef(() => MerchandiseModule),
    forwardRef(() => InsuranceModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => DataHandlerModule),
    forwardRef(() => TemplateModule),
    SequelizeModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async () => {
        return {
          dialect: 'postgres',
          host: process.env.DB_HOST,
          port: Number(process.env.DB_PORT),
          username: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME,
          autoLoadModels: true,
          underscored: true,
          synchronize: true,
          logging: false,
        };
      },
      inject: [ConfigService],
    }),
    SequelizeModule.forFeature([
      GlobalCompaniesPortalUsers,
      PortalUser,
      PhoneNumbers,
      GlobalCompany,
      GlobalCompanyWebsites,
      Permission,
      UserFacilityPermission,
      UserFacilities,
      PermissionCategory,
    ]),
  ],
  providers: [DatabaseService, CompanyService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
