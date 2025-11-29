import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '@/database/database.service';
import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GlobalCompany } from './entities/global_companies.entity';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import { envVar } from '@/config';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { getS3FileUrl } from '@/data-handler/helpers/s3-keygen.helper';

@Injectable()
export class CompanyService {
  constructor(
    @Inject(forwardRef(() => DatabaseService))
    private readonly databaseService: DatabaseService,
    @Inject(forwardRef(() => DataHandlerService))
    private readonly dataHandlerService: DataHandlerService
  ) {}

  async getCompanyCurrency(companyId: number) {
    const company = await GlobalCompany.findByPk(companyId);

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return company.currency;
  }

  async registerNewCompany(companyName: string): Promise<{ message: string }> {
    await this.databaseService.registerTenant(
      `tenant_${companyName.split(' ').join('_').toLowerCase()}`
    );

    try {
      await GlobalCompany.create({
        name: companyName,
        dbName: companyName,
        created_at: new Date(),
      });
    } catch (error: unknown) {
      if (error) {
        throw new BadRequestException('Error during company creation');
      }
    }

    return { message: `${companyName} created` };
  }

  async delete(companyId: number): Promise<{ message: string }> {
    const company = await GlobalCompany.findByPk(companyId);

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    await company.destroy();

    return { message: ` deleted` };
  }

  async getIdByName(companyName: string) {
    const company = await GlobalCompany.findOne({
      where: {
        name: companyName,
      },
    });

    if (!company) {
      throw new NotFoundException('Company Not Found');
    }

    return company.id;
  }

  async getNameById(companyId: number) {
    const company = await GlobalCompany.findByPk(companyId);

    if (!company) {
      throw new NotFoundException('Company Not Found');
    }

    return company.name;
  }

  async getTenantNameById(companyId: number) {
    const company = await GlobalCompany.findByPk(companyId);

    if (!company) {
      throw new NotFoundException('Company Not Found');
    }

    return `tenant_${company.dbName.split(' ').join('_').toLowerCase()}`;
  }

  async getCompanyById(
    companyId: number,
    onlyId: boolean
  ): Promise<number | GlobalCompany> {
    const company = await GlobalCompany.findByPk(companyId);

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return onlyId ? company.id : company;
  }

  async synchronize() {
    const allDbNames = await GlobalCompany.findAll({ attributes: ['dbName'] });
    const filteredDbNames = allDbNames.map(
      (companyData) =>
        `tenant_${companyData.dbName.split(' ').join('_').toLowerCase()}`
    );

    filteredDbNames.push(envVar.DB.name);

    const result =
      await this.databaseService.synchronizeAllDatabases(filteredDbNames);

    return result;
  }

  async updateCompanyProfile(
    id: number,
    name?: string,
    logo?: Express.Multer.File,
    removeCompanyLogo?: boolean
  ) {
    const company = await GlobalCompany.findByPk(id);
    if (!company) {
      throw new Error('Company not found');
    }

    if (name) {
      await company.update({
        name,
      });
    }

    if (logo) {
      const faviconImageUrl = (
        await this.dataHandlerService.uploadData([logo], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];

      if (company.logo) {
        await this.dataHandlerService.deleteOptimizedAndOriginal(company.logo);
      }

      company.logo = faviconImageUrl;
      await company.save().catch((error) => {
        throw new ConflictException(
          `Failed to update global company: ${error.message}`
        );
      });
    }

    if (removeCompanyLogo && company.logo) {
      await this.dataHandlerService.deleteOptimizedAndOriginal(company.logo);
      company.logo = null;
      await company.save();
    }

    return { logo: !company.logo ? null : getS3FileUrl(company.logo) };
  }
}
