import {
  ConflictException,
  Injectable,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { Op } from 'sequelize';
import { Facility } from '@/facility/entities/facilities.entity';
import { FacilityWebsite } from './entities/facility_website.entity';
import { Website } from './entities/website.entity';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import { GlobalCompanyWebsites } from '@/company/entities/global_companies_websites.entity';
import axios from 'axios';
import * as qs from 'qs';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from '@nestjs/config';
import { FacilityService } from '@/facility/facility.service';
import { PersonalInformationService } from '@/personal-information/personal-information.service';
import { getS3FileUrl } from '@/data-handler/helpers/s3-keygen.helper';
import {
  PersonalInfoModelTypeEnum,
  PersonalInfoTypeEnum,
} from '@/personal-information/interfaces/company-info.interface';
import { GetAllWebsitesDto } from './dtos/query.dto';

@Injectable()
export class WebsiteService {
  constructor(
    private readonly dataHandlerService: DataHandlerService,
    private readonly httpService: HttpService,
    private readonly personalInformationService: PersonalInformationService,
    private readonly configService: ConfigService,
    private readonly facilityService: FacilityService
  ) {}

  private readonly AZURE_CLIENT_ID =
    this.configService.get('AZURE_DNS.clientId');
  private readonly AZURE_CLIENT_SECRET = this.configService.get(
    'AZURE_DNS.clientSecret'
  );
  private readonly AZURE_SCOPE = this.configService.get('AZURE_DNS.scope');
  private readonly AZURE_TENANT_ID =
    this.configService.get('AZURE_DNS.tenantId');
  private readonly AZURE_RESOURCE_GROUP = this.configService.get(
    'AZURE_DNS.resourceGroup'
  );
  private readonly AZURE_SITE_NAME =
    this.configService.get('AZURE_DNS.siteName');
  private readonly AZURE_SUBSCRIPTION_ID = this.configService.get(
    'AZURE_DNS.subscriptionId'
  );

  private accessToken: string | null = null;
  private tokenExpiry: number | null = null;

  async createWebsite(
    {
      url,
      facilityIds,
      recipientEmail,
      senderEmail,
    }: {
      url: string;
      facilityIds: number[];
      recipientEmail: string;
      senderEmail: string;
    },
    companyId: number,
    faviconImage?: Express.Multer.File
  ) {
    // try {
    //   await this.deployToAzure(url, companyId);
    // } catch (e) {
    //   throw new ConflictException(e);
    // }
    const existingWebsite = await Website.findOne({
      where: { url },
    });

    if (existingWebsite) {
      throw new ConflictException('Website already exist');
    }
    let websiteFaviconUrl = null;
    if (faviconImage) {
      websiteFaviconUrl = (
        await this.dataHandlerService.uploadData([faviconImage], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];
    }

    const websiteData = await Website.create({
      url,
      recipientEmail,
      senderEmail,
      faviconImage: websiteFaviconUrl,
    }).catch((error) => {
      throw new ConflictException(`Failed to create website: ${error.message}`);
    });

    await GlobalCompanyWebsites.create({
      domain: url,
      globalCompanyId: companyId,
    });

    await Promise.all(
      facilityIds.map((facilityId, index) => {
        return FacilityWebsite.create({
          facilityId,
          websiteId: websiteData.id,
          defaultFacility: !index,
        });
      })
    );

    return websiteData.id;
  }

  async getWebsiteById(websiteId: number) {
    const websiteData = await Website.findByPk(websiteId, {
      include: [
        {
          model: FacilityWebsite,
          include: [{ model: Facility, attributes: ['id', 'name'] }],
        },
      ],
    });

    if (!websiteData) {
      throw new NotFoundException('Website not found');
    }

    const data = await Promise.all(
      websiteData.facilityWebsites.map(async (facility) => {
        const address =
          await this.personalInformationService.getPersonalInformationByModel(
            PersonalInfoModelTypeEnum.facility,
            facility.facilityId,
            PersonalInfoTypeEnum.address
          );
        const phoneNumbers =
          await this.personalInformationService.getPersonalInformationByModel(
            PersonalInfoModelTypeEnum.facility,
            facility.facilityId,
            PersonalInfoTypeEnum.phone
          );
        return { ...facility.toJSON(), phoneNumbers, address };
      })
    );

    return {
      ...websiteData.toJSON(),
      faviconImage: websiteData.faviconImage
        ? getS3FileUrl(websiteData.faviconImage)
        : null,
      facilityWebsites: data,
    };
  }

  async getWebsites({
    facilityIds = [],
    name,
    page,
    pageSize,
  }: GetAllWebsitesDto) {
    const whereCondition: any = {};
    if (name) {
      whereCondition[Op.or] = [{ url: { [Op.iLike]: `%${name}%` } }];
    }

    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      facilityWhereCondition[Op.or] = [{ id: { [Op.in]: facilityIds } }];
    }

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const count = await Website.count({
      distinct: true,
      where: whereCondition,
      include: [
        {
          required: true,
          model: FacilityWebsite,
          include: [
            {
              model: Facility,
              as: 'facility',
              required: true,
              where: facilityWhereCondition,
            },
          ],
        },
      ],
    });

    const rows = await Website.findAll({
      order: [['createdAt', 'DESC']],
      where: whereCondition,
      include: [
        {
          model: FacilityWebsite,
          include: [
            {
              model: Facility,
              as: 'facility',
              required: !!(facilityIds && facilityIds.length),
              where: facilityWhereCondition,
              attributes: ['id', 'name'],
            },
          ],
        },
      ],
      offset,
      limit: pageSize || 10,
    });

    const facilityList: any =
      await this.facilityService.getFacilitiesForAdmin();

    if (!rows.length) {
      return {
        data: [],
        total: count,
        facilityList,
        currentPage: Number(page),
        totalPages: Math.ceil(count / (pageSize || 10)),
      };
    }

    const filteredRows = rows.map((row) => ({
      ...rows,
      faviconImage: row.faviconImage ? getS3FileUrl(row.faviconImage) : null,
    }));

    return {
      data: filteredRows,
      total: count,
      facilityList,
      currentPage: page || 1,
      totalPages: Math.ceil(count / (pageSize || 10)),
    };
  }

  async updateWebsite(
    id: number,
    {
      url,
      facilityIds,
      recipientEmail,
      senderEmail,
      fontFamily,
      borderRadius,
      borderWidth,
      shadow,
      borderColor,
      primaryColor,
      secondaryColor,
      tertinaryColor,
      isCompanyWebsite = false,
    }: {
      url?: string;
      facilityIds?: number[];
      recipientEmail?: string;
      senderEmail?: string;
      fontFamily?: string;
      borderRadius?: number;
      borderWidth?: number;
      shadow?: string;
      borderColor?: string;
      primaryColor?: string;
      secondaryColor?: string;
      tertinaryColor?: string;
      isCompanyWebsite?: boolean;
    },
    {
      faviconImage,
      facilityLogo,
      landingLogo,
    }: {
      faviconImage?: Express.Multer.File[];
      facilityLogo?: Express.Multer.File[];
      landingLogo?: Express.Multer.File[];
    }
  ) {
    const websiteData = await Website.findByPk(id);
    if (!websiteData) {
      throw new NotFoundException('Website not found');
    }

    const updates: Partial<typeof websiteData> = {};
    if (url) {
      updates.url = url;

      const companyWebsite = await GlobalCompanyWebsites.findOne({
        where: { domain: websiteData.url },
      });

      if (!companyWebsite) {
        throw new HttpException('Company website not found', 404);
      }

      const existingDomain = await GlobalCompanyWebsites.findOne({
        where: { domain: url },
      });

      if (!(existingDomain && existingDomain.id !== companyWebsite.id)) {
        await companyWebsite.update({ domain: url });
      }
    }

    if (isCompanyWebsite) {
      updates.fontFamily = fontFamily;
      updates.borderRadius = borderRadius;
      updates.borderWidth = borderWidth;
      updates.shadow = shadow;
      updates.borderColor = borderColor;
      updates.primaryColor = primaryColor;
      updates.secondaryColor = secondaryColor;
      updates.tertinaryColor = tertinaryColor;
    }
    if (recipientEmail) updates.recipientEmail = recipientEmail;
    if (senderEmail) updates.senderEmail = senderEmail;

    if (Object.keys(updates).length) {
      await websiteData.update(updates);
    }

    if (faviconImage?.length) {
      const faviconImageUrl = (
        await this.dataHandlerService.uploadData([faviconImage[0]], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];

      if (websiteData.faviconImage) {
        await this.dataHandlerService.deleteOptimizedAndOriginal(
          websiteData.faviconImage
        );
      }

      websiteData.faviconImage = faviconImageUrl;
      await websiteData.save();
    }

    if (isCompanyWebsite) {
      let facilityLogoUrl = '';
      let landingLogoUrl = '';

      if (facilityLogo?.length) {
        facilityLogoUrl = (
          await this.dataHandlerService.uploadData([facilityLogo[0]], {
            addResized: true,
            addDate: true,
          })
        ).originalFileNames[0];
      }
      if (websiteData.facilityLogo) {
        await this.dataHandlerService.deleteOptimizedAndOriginal(
          websiteData.facilityLogo
        );
      }

      if (landingLogo?.length) {
        landingLogoUrl = (
          await this.dataHandlerService.uploadData([landingLogo[0]], {
            addResized: true,
            addDate: true,
          })
        ).originalFileNames[0];

        if (websiteData.landingLogo) {
          await this.dataHandlerService.deleteOptimizedAndOriginal(
            websiteData.landingLogo
          );
        }
      }

      websiteData.facilityLogo = facilityLogoUrl;
      websiteData.landingLogo = landingLogoUrl;
      await websiteData.save();
    }

    if (facilityIds && facilityIds.length) {
      try {
        await this.updateFacilities(id, facilityIds);
      } catch (error) {
        console.error('Error updating facility connections:', error);
      }
    }

    return websiteData;
  }

  async updateFacilities(id: number, facilityData: number[]) {
    const existingConnections = await FacilityWebsite.findAll({
      where: { websiteId: id },
      raw: true,
    });

    const defaultId = existingConnections.find((f) => !!f.defaultFacility)?.id;

    const existingFacilityIds = existingConnections.map(
      (conn) => conn.facilityId
    );

    const facilitiesToAdd = facilityData.filter(
      (facilityId) => !existingFacilityIds.includes(facilityId)
    );

    const facilitiesToRemove = existingFacilityIds.filter(
      (facilityId) => !facilityData.includes(facilityId)
    );

    const isDefault = facilitiesToRemove.includes(defaultId);

    if (facilitiesToAdd.length > 0) {
      await FacilityWebsite.bulkCreate(
        facilitiesToAdd.map((facilityId, index) => ({
          websiteId: id,
          facilityId,
          defaultFacility: isDefault && !index,
        }))
      );
    }

    if (facilitiesToRemove.length > 0) {
      await FacilityWebsite.destroy({
        where: { websiteId: id, facilityId: facilitiesToRemove },
      });
    }
  }

  async deleteWebsite(id: number): Promise<void> {
    const websiteData = await Website.findByPk(id);

    if (!websiteData) {
      throw new NotFoundException('Website not found');
    }

    const companyWebsite = await GlobalCompanyWebsites.findOne({
      where: {
        domain: websiteData.url,
      },
    });

    await companyWebsite?.destroy().catch((error) => {
      throw new ConflictException(`Failed to delete website: ${error.message}`);
    });

    await websiteData.destroy().catch((error) => {
      throw new ConflictException(`Failed to delete website: ${error.message}`);
    });
  }

  async getWebSiteByFacilityId(facilityId: number): Promise<Website> {
    const websites = await Website.findAll({
      include: {
        model: FacilityWebsite,
        where: { facilityId },
      },
    });

    if (!websites || websites.length === 0) {
      throw new NotFoundException('Websites not found for this facility');
    }

    return websites[0];
  }

  async setFacilityWebsite(websiteId: number, facilityId: number) {
    const [website, facility] = await Promise.all([
      Website.findByPk(websiteId),
      Facility.findByPk(facilityId),
    ]);

    if (!website || !facility) {
      throw new NotFoundException('Website or Facility not found');
    }

    const [connection, created] = await FacilityWebsite.findOrCreate({
      where: { facilityId },
      defaults: { facilityId, websiteId, defaultFacility: false },
    });

    if (!created && connection.websiteId === websiteId) {
      throw new NotFoundException('Website already connected');
    }

    await connection.update({ websiteId });
  }

  async deployToAzure(domain: string, companyId: number) {
    console.log(domain);
    const accessToken = await this.getAccessToken();
    const url = `https://management.azure.com/subscriptions/${this.AZURE_SUBSCRIPTION_ID}/resourceGroups/${this.AZURE_RESOURCE_GROUP}/providers/Microsoft.Web/staticSites/${this.AZURE_SITE_NAME}/customDomains/${domain}?api-version=2022-09-01`;
    const body = {
      properties: {
        validationMethod: 'cname-delegation',
      },
    };

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    };

    try {
      const response = await firstValueFrom(
        this.httpService.put(url, body, { headers })
      );

      return {
        domain: `${domain}?companyId=${companyId}`,
      };
    } catch (error: any) {
      console.error(error.response?.data || error.message);
      throw new HttpException(error, 500);
    }
  }

  async getAccessToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    if (this.accessToken && this.tokenExpiry && now < this.tokenExpiry - 60) {
      return this.accessToken;
    }

    const url = `https://login.microsoftonline.com/${this.AZURE_TENANT_ID}/oauth2/v2.0/token`;

    const payload = {
      grant_type: 'client_credentials',
      client_id: this.AZURE_CLIENT_ID,
      client_secret: this.AZURE_CLIENT_SECRET,
      scope: this.AZURE_SCOPE,
    };

    try {
      const response = await axios.post(url, qs.stringify(payload), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });

      const { access_token, expires_in } = response.data;
      this.accessToken = access_token;
      this.tokenExpiry = now + expires_in;

      return access_token;
    } catch (error: any) {
      throw new Error(error);
    }
  }

  async isDomainAllowed(origin: string): Promise<boolean> {
    if (!origin) return false;
    const allowedOrigins = [
      /^https?:\/\/localhost(:\d+)?$/,
      /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
      'https://jolly-beach-07ae3110f.6.azurestaticapps.net',
      'https://ambitious-flower-0a705ad0f.4.azurestaticapps.net',
      'https://delightful-smoke-0b5e09e0f.4.azurestaticapps.net',
      'https://app.slfstrg.com',
      'https://development-ayayfravbueugscz.canadacentral-01.azurewebsites.net',
      'https://smart-storebox-be-production.up.railway.app',
      'https://smart-storebox-fe-admin.vercel.app',
      'https://smart-storebox-fe-customer.vercel.app',
    ];

    const isAllowedStatic = allowedOrigins.some((allowed) => {
      if (allowed instanceof RegExp) {
        return allowed.test(origin);
      }
      return origin === allowed;
    });

    if (isAllowedStatic) {
      return true;
    }

    const domain = await GlobalCompanyWebsites.findOne({
      where: { domain: origin },
    });

    return !!domain;
  }

  async isAvailableForEnteredFacilities(facilityIds: number[]) {
    const filtered = Array.from(
      new Set(facilityIds.filter((n) => typeof n === 'number' && !isNaN(n)))
    );

    const websites = await FacilityWebsite.findAll({
      where: {
        facilityId: {
          [Op.in]: filtered,
        },
      },
    });

    return websites.length === filtered.length;
  }
}
