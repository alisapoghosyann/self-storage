import { PersonalInformationService } from './../personal-information/personal-information.service';
import { DatabaseService } from './../database/database.service';
import {
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Facility } from './entities/facilities.entity';
import { errMessages } from './constants';
import { WorkingHours } from './entities/working_hours.entity';
import { SocialMedia } from './entities/social_media.entity';
import { Op } from 'sequelize';
import {
  ICreateFacilityData,
  IFacilityGetNamesOptions,
  IUpdateFacility,
  IWorkingHours,
} from './interfaces/facility.interface';
import { UserFacilityPermission } from '@/permission/entities/user_facility_permissions.entity';
import { Permission } from '@/permission/entities/permissions.entity';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import { UserCompanyService } from '@/user/user-company.service';
import { PortalUser } from '@/user/entities/portal_users.entity';
import { UserFacilities } from '@/permission/entities/user_facilities.entity';
import { FacilityWebsite } from '@/website/entities/facility_website.entity';
import { Website } from '@/website/entities/website.entity';
import { Filter } from '@/filter/entities/filter.entity';
import { FacilityFilters } from '@/filter/entities/facility_filters.entity';
import {
  PersonalInfoModelTypeEnum,
  PersonalInfoTypeEnum,
} from '@/personal-information/interfaces/company-info.interface';

@Injectable()
export class FacilityService {
  constructor(
    private readonly dataHandlerService: DataHandlerService,
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    private readonly personalInformationService: PersonalInformationService
  ) {}

  private validateWorkingHours(hours: IWorkingHours[]): void {
    const daysGrouped: { [key: string]: { from: string; to: string }[] } = {};

    for (const hour of hours) {
      if (!daysGrouped[hour.weekday]) {
        daysGrouped[hour.weekday] = [];
      }
      daysGrouped[hour.weekday].push({ from: hour.from, to: hour.to });
    }

    for (const [day, intervals] of Object.entries(daysGrouped)) {
      intervals.sort((a, b) => a.from.localeCompare(b.from));
      for (let i = 0; i < intervals.length; i++) {
        const { from, to } = intervals[i];

        if (from >= to) {
          throw new ConflictException(
            `Invalid time interval on ${day}: ${from} - ${to}`
          );
        }

        if (i < intervals.length - 1) {
          const nextFrom = intervals[i + 1].from;
          if (to > nextFrom) {
            throw new ConflictException(
              `Overlapping hours on ${day}: ${from} - ${to} and ${nextFrom}`
            );
          }
        }
      }
    }
  }

  async createFacility(
    facilityData: ICreateFacilityData,
    landingPageImage?: Express.Multer.File,
    facilityLogoImage?: Express.Multer.File
  ): Promise<void> {
    const { name, address, hours, social, phoneNumbers } = facilityData;

    this.validateWorkingHours(hours);

    const existingFacility = await Facility.findOne({
      where: { name },
    });
    if (existingFacility) {
      throw new ConflictException(errMessages.alreadyExist);
    }

    let landingImageUrl = null;
    if (landingPageImage) {
      landingImageUrl = (
        await this.dataHandlerService.uploadData([landingPageImage], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];
    }

    let facilityLogoUrl = null;
    if (facilityLogoImage) {
      facilityLogoUrl = (
        await this.dataHandlerService.uploadData([facilityLogoImage], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];
    }

    const facility = await Facility.create({
      name,
      landingPageImageUrl: landingImageUrl,
      facilityLogoImageUrl: facilityLogoUrl,
    }).catch((error) => {
      throw new ConflictException(
        `Failed to create facility: ${error.message}`
      );
    });

    await this.personalInformationService.createPersonalInformation(
      PersonalInfoModelTypeEnum.facility,
      facility.id,
      address,
      PersonalInfoTypeEnum.address
    );

    await Promise.all(
      hours.map((wh) =>
        WorkingHours.create({
          weekday: wh.weekday,
          from: wh.from,
          to: wh.to,
          facilityId: facility.id,
        }).catch((error) => {
          throw new ConflictException(
            `Failed to create working hours: ${error.message}`
          );
        })
      )
    );

    await Promise.all(
      social.map((social) =>
        SocialMedia.create({
          name: social.name,
          url: social.url,
          facilityId: facility.id,
        }).catch((error) => {
          throw new ConflictException(
            `Failed to create social media: ${error.message}`
          );
        })
      )
    );

    await Promise.all(
      phoneNumbers.map((phoneNumber) => {
        return this.personalInformationService.createPersonalInformation(
          PersonalInfoModelTypeEnum.facility,
          facility.id,
          phoneNumber,
          PersonalInfoTypeEnum.phone
        );
      })
    );

    const filters = await Filter.findAll({
      where: { id: { [Op.in]: [1, 2] } },
    });

    for (const filter of filters) {
      await FacilityFilters.findOrCreate({
        where: { facilityId: facility.id, filterId: filter.id },
        defaults: {
          facilityId: facility.id,
          filterId: filter.id,
        },
      });
    }
  }

  async updateFacilityById(
    facilityId: number,
    facilityData: IUpdateFacility,
    companyId: number,
    landingPageImage?: Express.Multer.File,
    facilityLogoImage?: Express.Multer.File
  ): Promise<void> {
    const facility = await Facility.findOne({
      where: { id: facilityId },
    });

    if (!facility) {
      throw new NotFoundException(`Facility with id "${facilityId}" not found`);
    }
    if (landingPageImage) {
      const landingImageUrl = (
        await this.dataHandlerService.uploadData([landingPageImage], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];
      if (facility.facilityLogoImageUrl) {
        await this.dataHandlerService.deleteOptimizedAndOriginal(
          facility.facilityLogoImageUrl
        );
      }
      facility.facilityLogoImageUrl = landingImageUrl;
      await facility.save().catch((error) => {
        throw new ConflictException(
          `Failed to update facility: ${error.message}`
        );
      });
    }

    if (facilityLogoImage) {
      const facilityLogoUrl = (
        await this.dataHandlerService.uploadData([facilityLogoImage], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];
      if (facility.landingPageImageUrl) {
        await this.dataHandlerService.deleteOptimizedAndOriginal(
          facility.landingPageImageUrl
        );
      }
      facility.landingPageImageUrl = facilityLogoUrl;
      await facility.save().catch((error) => {
        throw new ConflictException(
          `Failed to update facility: ${error.message}`
        );
      });
    }

    if (facilityData.name) {
      const oldFacilityName = facility.name;
      facility.name = facilityData.name;
      await facility.save().catch((error) => {
        throw new ConflictException(
          `Failed to update facility: ${error.message}`
        );
      });

      await UserFacilities.update(
        { facilityName: facilityData.name },
        {
          where: { globalCompanyId: companyId, facilityName: oldFacilityName },
        }
      ).catch((error) => {
        throw new ConflictException(
          `Failed to update UserFacilities: ${error.message}`
        );
      });
    }

    if (facilityData.address) {
      await this.personalInformationService.deletePersonalInformation(
        PersonalInfoModelTypeEnum.facility,
        facility.id,
        PersonalInfoTypeEnum.address
      );

      await this.personalInformationService.createPersonalInformation(
        PersonalInfoModelTypeEnum.facility,
        facility.id,
        facilityData.address,
        PersonalInfoTypeEnum.address
      );
    }

    if (facilityData.hours) {
      await WorkingHours.destroy({ where: { facilityId: facility.id } }).catch(
        (error) => {
          throw new ConflictException(
            `Failed to update working hours: ${error.message}`
          );
        }
      );
      await Promise.all(
        facilityData.hours.map((wh) =>
          WorkingHours.create({
            weekday: wh.weekday,
            from: wh.from,
            to: wh.to,
            facilityId: facility.id,
          }).catch((error) => {
            throw new ConflictException(
              `Failed to create working hours: ${error.message}`
            );
          })
        )
      );
    }

    if (facilityData.social) {
      await SocialMedia.destroy({ where: { facilityId: facility.id } }).catch(
        (error) => {
          throw new ConflictException(
            `Failed to update social media: ${error.message}`
          );
        }
      );

      await Promise.all(
        facilityData.social.map((social) =>
          SocialMedia.create({
            name: social.name,
            url: social.url,
            facilityId: facility.id,
          }).catch((error) => {
            throw new ConflictException(
              `Failed to create social media: ${error.message}`
            );
          })
        )
      );
    }

    if (facilityData.phoneNumbers) {
      this.personalInformationService.deletePersonalInformation(
        PersonalInfoModelTypeEnum.facility,
        facility.id,
        PersonalInfoTypeEnum.phone
      );

      await Promise.all(
        facilityData.phoneNumbers.map((phoneNumber) =>
          this.personalInformationService.createPersonalInformation(
            PersonalInfoModelTypeEnum.facility,
            facility.id,
            phoneNumber,
            PersonalInfoTypeEnum.phone
          )
        )
      );
    }
  }

  async deleteFacilityById(facilityId: number): Promise<void> {
    const facility = await Facility.findByPk(facilityId);

    if (!facility) {
      throw new NotFoundException(`Facility with id "${facilityId}" not found`);
    }

    await this.personalInformationService.deletePersonalInformation(
      PersonalInfoModelTypeEnum.facility,
      facility.id,
      PersonalInfoTypeEnum.address
    );
    await this.personalInformationService.deletePersonalInformation(
      PersonalInfoModelTypeEnum.facility,
      facility.id,
      PersonalInfoTypeEnum.phone
    );

    await facility.destroy().catch((error) => {
      throw new ConflictException(
        `Failed to delete facility: ${error.message}`
      );
    });

    if (facility.landingPageImageUrl) {
      await this.dataHandlerService.deleteMany([facility.landingPageImageUrl]);
    }

    if (facility.facilityLogoImageUrl) {
      await this.dataHandlerService.deleteMany([facility.facilityLogoImageUrl]);
    }
  }

  async getFacilityById(facilityId: number) {
    const facility = await Facility.findByPk(facilityId, {
      include: [
        {
          model: WorkingHours,
          attributes: ['weekday', 'from', 'to', 'id'],
          required: false,
        },
        {
          model: SocialMedia,
          attributes: ['id', 'name', 'url'],
          required: false,
        },
        {
          model: FacilityWebsite,
          include: [{ model: Website }],
        },
      ],
    });

    if (!facility) {
      return {};
    }

    const address =
      await this.personalInformationService.getPersonalInformationByModel(
        PersonalInfoModelTypeEnum.facility,
        facility.id,
        PersonalInfoTypeEnum.address
      );

    const phoneNumbers =
      await this.personalInformationService.getPersonalInformationByModel(
        PersonalInfoModelTypeEnum.facility,
        facility.id,
        PersonalInfoTypeEnum.phone
      );

    return { ...facility.toJSON(), phoneNumbers, address };
  }

  async getAllFacilities(
    page: number = 1,
    pageSize: number = 10,
    userId: number,
    companyId: number,
    IsAllData: boolean = true,
    name?: string
  ) {
    const offset = (page - 1) * pageSize;
    let facilityIds: number[] = [];
    let facilityList;
    if (userId) {
      const portalUser = await this.userCompanyService.getPortalUser({
        userId,
      });

      if (!portalUser) {
        throw new NotFoundException('portal user not found');
      }

      facilityIds = (await this.getAllUserFacilityIdsInCompany(companyId, {
        portalUserId: portalUser.id,
      })) as number[];

      facilityList = facilityIds.reduce(
        (acc, facilityId) => {
          acc[facilityId] = [];

          return acc;
        },
        {} as Record<string, number[]>
      );
    }

    const whereCondition: any = userId
      ? {
          id: { [Op.in]: facilityIds },
          ...(name && { name: { [Op.iLike]: `%${name}%` } }),
        }
      : { ...(name && { name: { [Op.iLike]: `%${name}%` } }) };

    let rows: any = [];
    let count: any = 0;

    if (IsAllData) {
      const { rows: facilities, count: total } = await Facility.findAndCountAll(
        {
          attributes: { exclude: ['updatedAt', 'deletedAt'] },
          where: whereCondition,
          limit: pageSize,
          order: [['createdAt', 'DESC']],
          offset,
          include: [
            {
              model: WorkingHours,
              as: 'workingHours',
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
            },
            {
              model: SocialMedia,
              as: 'socialMedia',
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
            },
            {
              model: FacilityWebsite,
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
              include: [
                {
                  model: Website,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
                },
              ],
            },
          ],
          distinct: true,
        }
      );

      rows = facilities;
      count = total;
    } else {
      const { rows: facilities, count: total } = await Facility.findAndCountAll(
        {
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
            include: ['id', 'name'],
          },
          where: whereCondition,
          distinct: true,
        }
      );

      rows = facilities;
      count = total;
    }

    if (!rows || rows.length === 0) {
      return {
        data: [],
        total: count,
        facilityList,
        totalPages: Math.ceil(count / pageSize),
        currentPage: +page,
      };
    }

    const data = await Promise.all(
      rows.map(async (facility: Facility) => {
        const address =
          await this.personalInformationService.getPersonalInformationByModel(
            PersonalInfoModelTypeEnum.facility,
            facility.id,
            PersonalInfoTypeEnum.address
          );
        const phoneNumbers =
          await this.personalInformationService.getPersonalInformationByModel(
            PersonalInfoModelTypeEnum.facility,
            facility.id,
            PersonalInfoTypeEnum.phone
          );
        return { ...facility.toJSON(), phoneNumbers, address };
      })
    );

    return {
      data,
      total: count,
      facilityList,
      totalPages: Math.ceil(count / pageSize),
      currentPage: +page,
    };
  }

  async getAllUserFacilityIdsInCompany(
    companyId: number,
    {
      email,
      portalUserId,
      companyUserId,
      forPermission,
      withId,
    }: IFacilityGetNamesOptions
  ) {
    const permissionWhere: any = {};
    const userWhere: any = { globalCompanyId: companyId };

    const isAdmin = await this.userCompanyService.isAdmin({
      email,
      companyId,
      portalUserId,
      companyUserId,
    });

    if (!isAdmin) {
      const portalUserIdData =
        portalUserId ||
        (
          (await this.userCompanyService.getPortalUser({
            userId: companyUserId as number,
          })) as PortalUser
        ).id;

      userWhere.portalUserId = portalUserIdData;
    }

    if (forPermission && !isAdmin) {
      permissionWhere.name = { [Op.like]: `${forPermission}` };
    }

    if (!isAdmin) {
      const { rows } = await UserFacilities.findAndCountAll({
        where: userWhere,
        include: [
          {
            model: UserFacilityPermission,
            include: [
              {
                model: Permission,
                where: permissionWhere,
              },
            ],
          },
        ],
        attributes: ['facilityId'],
      });

      const facilityIds = new Set(rows.map((facility) => facility.facilityId));

      return [...facilityIds] as number[];
    } else {
      const { rows } = await Facility.findAndCountAll({
        attributes: ['name', 'id'],
      });

      if (withId) {
        const uniqueFacilities = new Map<
          string,
          { id: number; name: string }
        >();

        rows.forEach((facility) => {
          if (!uniqueFacilities.has(facility.name)) {
            uniqueFacilities.set(facility.name, {
              id: facility.id,
              name: facility.name,
            });
          }
        });

        return Array.from(uniqueFacilities.values());
      }

      return [...new Set(rows.map((facility) => facility.id))] as number[];
    }
  }

  async getFacilitiesForAdmin() {
    const { rows } = await Facility.findAndCountAll({
      attributes: ['name', 'id'],
    });

    const uniqueFacilities = new Map<string, { id: number; name: string }>();

    rows.forEach((facility) => {
      if (!uniqueFacilities.has(facility.name)) {
        uniqueFacilities.set(facility.name, {
          id: facility.id,
          name: facility.name,
        });
      }
    });

    return Array.from(uniqueFacilities.values());
  }
}
