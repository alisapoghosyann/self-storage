import { TenantCharacteristicDetails } from '@/tenant/entities/characteristics/tenant_characteristics_details.entity';
import { SeederService } from '@/seeders/auth-seeder.service';
import { Address } from '@/personal-information/entities/address.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { UnitDimension } from '@/unit/entities/unit_dimensions.entity';
import { UnitSize } from '@/unit/entities/unit_size.entity';
import {
  forwardRef,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Sequelize, SequelizeOptions } from 'sequelize-typescript';
import { WorkingHours } from '@/facility/entities/working_hours.entity';
import { SocialMedia } from '@/facility/entities/social_media.entity';
import { PhoneNumbers } from '@/personal-information/entities/phone.entity';
import { FacilityUnitSize } from '@/unit/entities/facility_unit_sizes.entity';
import { FacilityRow } from '@/facility/entities/facility_row.entity';
import { Tenant } from '@/tenant/entities/tenant.entity';
import { TenantCharacteristic } from '@/tenant/entities/characteristics/tenant_characteristics.entity';
import { StorageUnitPackage } from '@/package/entities/package.entity';
import { UnitPackageType } from '@/package/entities/package_type.entity';
import { Pricing } from '@/pricing/entities/pricing.entity';
import { PricingGroup } from '@/pricing/entities/pricing_group.entity';
import { UnitPackage } from '@/package/entities/unit_package.entity';
import { GlobalCompaniesPortalUsers } from '@/user/entities/global_companies_portal_users.entity';
import { PortalUser } from '@/user/entities/portal_users.entity';
import { GlobalCompany } from '@/company/entities/global_companies.entity';
import { Permission } from '@/permission/entities/permissions.entity';
import { PermissionCategory } from '@/permission/entities/permission_categories.entity';
import { UserFacilityPermission } from '@/permission/entities/user_facility_permissions.entity';
import { Filter } from '@/filter/entities/filter.entity';
import { FacilityFilters } from '@/filter/entities/facility_filters.entity';
import { FilterOption } from '@/filter/entities/filter_options.entity';
import { CompanyService } from '@/company/company.service';
import { CompanyPhoneNumber } from '@/personal-information/entities/company_phone_number.entity';
import { UnitDimensionsFacility } from '@/unit/entities/unit_dimensions_facilities.entity';
import { FacilityPricing } from '@/pricing/entities/facility_pricing.entity';
import { UnitFilters } from '@/unit/entities/unit_filters.entity';
import { FacilitySeederService } from '@/seeders/facility-data-seeder.service';
import { FacilityInsurance } from '@/insurance/entities/facility_insurance_companies.entity';
import { InsuranceCompany } from '@/insurance/entities/insurance_companies.entity';
import { InsuranceCompanyTiers } from '@/insurance/entities/insurance_company_tiers.entity';
import { PackageTypeFeatures } from '@/package/entities/package_type_features.entity';
import { Merchandises } from '@/merchandise/entities/merchandises.entity';
import { FacilityMerchandise } from '@/merchandise/entities/facility_merchandises.entity';
import { StoredVehicles } from '@/tenant/entities/stored_vehicles.entity';
import { RentalInsurance } from '@/insurance/entities/rental_insurance.entity';
import { TenantContacts } from '@/tenant/entities/tenant_contacts.entity';
import { Characteristics } from '@/tenant/entities/characteristics/characteristics.entity';
import { CharacteristicDetails } from '@/tenant/entities/characteristics/characteristics_details.entity';
import { RentalPrices } from '@/rental/entities/rental_prices.entity';
import { RentalMerchandise } from '@/rental/entities/rental_merchandise.entity';
import { Rental } from '@/rental/entities/rental.entity';
import { TenantBusinessNames } from '@/tenant/entities/tenant-business-names.entity';
import { CompanyFile } from '@/data-handler/entities/company-file.entity';
import { PaymentMethods } from '@/stripe/entities/payment-methods.entity';
import { PaymentTransaction } from '@/stripe/entities/transactions.entity';
import { DocumentTemplateFacilities } from '@/template/entities/document-template-facility';
import { DocumentTemplate } from '@/template/entities/document-template.entity';
import { DocumentTemplateVariable } from '@/template/entities/document-template-variables';
import { UserFacilities } from '@/permission/entities/user_facilities.entity';
import { TenantFacilities } from '@/tenant/entities/tenant_facilities.entity';
import { FacilityWebsite } from '@/website/entities/facility_website.entity';
import { Website } from '@/website/entities/website.entity';
import { Invoice } from '@/invoice/entities/invoice.entity';
import { InvoiceItem } from '@/invoice/entities/invoice-item.entity';
import { InvoiceTransactions } from '@/invoice/entities/invoice-transactions.entity';
import { RentalSettingsFacilities } from '@/rental/entities/rental_settings_facilities.entity';
import { RentalSettings } from '@/rental/entities/rental_settings.entity';
import { RentalSettingsFees } from '@/fee/entities/rental_settings_fees.entity';
import { FeesFacilities } from '@/fee/entities/fee.facilities.entity';
import { Fee } from '@/fee/entities/fee.entity';
import { Tax } from '@/tax/entities/tax.entity';
import { TaxesFacilities } from '@/tax/entities/tax.facilities.entity';
import { GlobalCompanyWebsites } from '@/company/entities/global_companies_websites.entity';
import { ESigner } from '@/tenant/entities/e-signature/e-signers.entity';
import { ESignature } from '@/tenant/entities/e-signature/e-signature.entity';

@Injectable()
export class DatabaseService {
  private sequelize: Sequelize;
  private DB_HOST: string;
  private DB_PORT: string;
  private DB_NAME: string;
  private DB_USER: string;
  private DB_PASSWORD: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly seedService: SeederService,
    private readonly facilitySeedService: FacilitySeederService,
    @Inject(forwardRef(() => CompanyService))
    private readonly companyService: CompanyService
  ) {
    this.DB_HOST = this.configService.get<string>('DB_HOST') || 'localhost';
    this.DB_PORT = this.configService.get<string>('DB_PORT') || '5432';
    this.DB_NAME = this.configService.get<string>('DB_NAME') || 'storages';
    this.DB_USER = this.configService.get<string>('DB_USER') || 'postgres';
    this.DB_PASSWORD = this.configService.get<string>('DB_PASSWORD') || 'admin';

    this.sequelize = new Sequelize(this.getSequelizeData());
  }

  public async wrapSwitch<A extends any[], R>(
    func: (...args: A) => Promise<R>,
    companyId: number = -1
  ): Promise<(...args: A) => Promise<R>> {
    const currentDbName = this.sequelize.config.database;

    const dbName =
      companyId === -1
        ? this.DB_NAME
        : await this.companyService.getTenantNameById(companyId);

    Logger.log(currentDbName, dbName);
    if (currentDbName !== dbName) {
      await this.connectToTenantDB(dbName);
    }

    return async (...args: A): Promise<R> => {
      let result: R;
      try {
        result = await func(...args);
        if (currentDbName !== dbName) {
          await this.connectToTenantDB(currentDbName);
        }
        return result;
      } catch (error: any) {
        Logger.error(error);
        const status = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
        const message = error.message || 'Internal server error';

        if (currentDbName !== dbName) {
          await this.connectToTenantDB(currentDbName);
        }

        throw new HttpException({ message, status }, status);
      }
    };
  }

  private getSequelizeData(dbName: string = this.DB_NAME): SequelizeOptions {
    return {
      dialect: 'postgres',
      host: this.DB_HOST,
      port: parseInt(this.DB_PORT, 10),
      logging: false,
      username: this.DB_USER,
      password: this.DB_PASSWORD,
      database: dbName || this.DB_NAME,
      models:
        dbName !== this.DB_NAME
          ? [
              Address,
              Facility,
              WorkingHours,
              SocialMedia,
              StorageUnit,
              UnitDimension,
              UnitDimensionsFacility,
              UnitSize,
              FacilityUnitSize,
              FacilityRow,
              Filter,
              FacilityFilters,
              FilterOption,
              StorageUnitPackage,
              UnitPackageType,
              Pricing,
              PricingGroup,
              Website,
              Tenant,
              TenantCharacteristic,
              TenantCharacteristicDetails,
              UnitPackage,
              CompanyPhoneNumber,
              FacilityPricing,
              UnitFilters,
              InsuranceCompany,
              InsuranceCompanyTiers,
              FacilityInsurance,
              PackageTypeFeatures,
              Merchandises,
              FacilityMerchandise,
              RentalMerchandise,
              Rental,
              StoredVehicles,
              RentalPrices,
              RentalInsurance,
              TenantContacts,
              Characteristics,
              CharacteristicDetails,
              TenantBusinessNames,
              TenantFacilities,
              CompanyFile,
              PaymentMethods,
              PaymentTransaction,
              DocumentTemplateFacilities,
              DocumentTemplate,
              DocumentTemplateVariable,
              FacilityWebsite,
              Invoice,
              InvoiceItem,
              InvoiceTransactions,
              RentalSettings,
              RentalSettingsFacilities,
              RentalSettingsFees,
              FeesFacilities,
              Fee,
              TaxesFacilities,
              Tax,
              ESigner,
              ESignature,
            ]
          : [
              PhoneNumbers,
              GlobalCompaniesPortalUsers,
              PortalUser,
              GlobalCompany,
              GlobalCompanyWebsites,
              Permission,
              PermissionCategory,
              UserFacilityPermission,
              UserFacilities,
            ],
    };
  }

  async connectToGlobalDB(): Promise<void> {
    try {
      await this.sequelize.authenticate();
      Logger.log('Connected to Global Database');
    } catch (error) {
      console.error('Unable to connect to the database:', error);
    }
  }

  async createTenantDatabase(dbName: string): Promise<void> {
    const createDbQuery = `CREATE DATABASE ${dbName}`;
    try {
      await this.sequelize.query(createDbQuery);
      Logger.log(`Database ${dbName} created successfully`);
    } catch (error) {
      Logger.error('Error creating tenant database:', error);
    }
  }

  async connectToTenantDB(dbName: string): Promise<Sequelize> {
    const tenantSequelize = new Sequelize({
      ...this.getSequelizeData(dbName),
    });

    try {
      await tenantSequelize.authenticate();
      Logger.log(`Connected to Tenant Database: ${dbName}`);
      // await tenantSequelize.sync({ alter: true });
      Logger.log(`Tenant Database: ${dbName} synced`);
    } catch (error) {
      Logger.error(`Unable to connect to tenant database ${dbName}:`, error);
    }

    return tenantSequelize;
  }

  async registerTenant(dbName: string): Promise<void> {
    try {
      await this.createTenantDatabase(dbName);
      await this.connectToTenantDB(dbName);
      await this.seedService.seedPermissions();
    } catch (error) {
      console.error('Error during tenant registration:', error);
      throw new Error(
        `Failed to register tenant ${dbName.split('_').at(-1)}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  public getCurrentDBName(): string {
    const dbName = this.sequelize.config.database.split('tenant_').at(-1);
    return dbName as string;
  }

  private async getTenantSequelizeInstance(dbName: string): Promise<Sequelize> {
    const tenantSequelize = new Sequelize({
      ...this.getSequelizeData(dbName),
    });

    try {
      await tenantSequelize.authenticate();
      Logger.log(`Connected to Tenant Database: ${dbName}`);
    } catch (error) {
      Logger.error(`Unable to connect to tenant database ${dbName}:`, error);
      throw new Error(`Database connection failed for ${dbName}`);
    }

    return tenantSequelize;
  }
  public async synchronizeAllDatabases(dbNames: string[]) {
    const results = {
      success: [] as string[],
      failed: [] as { dbName: string; error: string }[],
    };

    for (const dbName of dbNames) {
      try {
        const tenantSequelize = await this.getTenantSequelizeInstance(dbName);
        await tenantSequelize.sync({ alter: true });
        await this.seedService.seedFilters();
        await this.facilitySeedService.seedFacilities();
        Logger.log(`Tenant Database: ${dbName} synced successfully`);
        results.success.push(dbName);
      } catch (error: any) {
        Logger.error(`Error syncing Tenant Database: ${dbName}`, error);
        results.failed.push({ dbName, error: error.message });
      }
    }

    if (results.success.length > 0) {
      Logger.log(
        `Databases synced successfully: ${results.success.join(', ')}`
      );
    }
    if (results.failed.length > 0) {
      Logger.error(
        `Databases failed to sync: ${results.failed
          .map((entry) => `${entry.dbName} (${entry.error})`)
          .join(', ')}`
      );
    }

    return results;
  }
}
