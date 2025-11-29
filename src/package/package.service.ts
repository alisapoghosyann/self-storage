import {
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Op } from 'sequelize';
import { StorageUnitPackage } from './entities/package.entity';
import { UnitPackageType } from './entities/package_type.entity';
import { UnitPackage } from './entities/unit_package.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import { PackageTypeFeatures } from './entities/package_type_features.entity';
import { FilterOption } from '@/filter/entities/filter_options.entity';
import { PermissionService } from '@/permission/permission.service';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { UserCompanyService } from '@/user/user-company.service';
import { FacilityService } from '@/facility/facility.service';
import { UnitDimension } from '@/unit/entities/unit_dimensions.entity';
import { Pricing } from '@/pricing/entities/pricing.entity';
import { Sequelize } from 'sequelize-typescript';
import { PricingGroup } from '@/pricing/entities/pricing_group.entity';
import { UnitFilters } from '@/unit/entities/unit_filters.entity';
import { Filter } from '@/filter/entities/filter.entity';
import { getS3FileUrl } from '@/data-handler/helpers/s3-keygen.helper';
import {
  CreatePackageDto,
  CreatePackageTypeDto,
  UpdatePackageDto,
  UpdatePackageTypeDto,
} from './package.dto';

@Injectable()
export class PackageService {
  constructor(
    private readonly dataHandlerService: DataHandlerService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    private readonly facilityService: FacilityService
  ) {}

  async createPackageType(
    unitPackageId: number,
    { name, exampleUnitId, units, features }: CreatePackageTypeDto
  ) {
    const packageType = await UnitPackageType.create({
      name,
      exampleUnitId: exampleUnitId,
      unitPackageId,
    });

    await Promise.all(
      units.map((unitId) =>
        UnitPackage.create({
          packageTypeId: packageType.id,
          unitId,
        })
      )
    );

    await Promise.all(
      features.map((optionId) =>
        PackageTypeFeatures.create({
          packageTypeId: packageType.id,
          optionId,
        })
      )
    );

    return packageType;
  }

  async updatePackageType(
    unitPackageId: number,
    typeId: number | null,
    payload: UpdatePackageTypeDto
  ) {
    let packageType;

    if (typeId) {
      packageType = await UnitPackageType.findByPk(typeId);
      if (packageType) {
        await packageType.update({
          name: payload?.name || packageType.name,
          exampleUnitId: payload?.exampleUnitId || packageType.exampleUnitId,
          unitPackageId: unitPackageId || packageType.unitPackageId,
        });
      }
    }

    if (!packageType) {
      packageType = await UnitPackageType.create({
        name: payload?.name,
        exampleUnitId: payload?.exampleUnitId,
        unitPackageId,
      });
    }
    if (payload?.features?.length) {
      await this.updateFeatures(packageType.id, payload.features);
    }

    const syncRecords = async (
      model: any,
      existingRecords: any[],
      newRecords: number[],
      identifier: string,
      packageTypeKey: string
    ) => {
      const existingIds = existingRecords.map((record) => record[identifier]);
      const toDelete = existingIds.filter((id) => !newRecords.includes(id));
      const toAdd = newRecords.filter((id) => !existingIds.includes(id));
      if (toDelete.length > 0) {
        await model.destroy({
          where: {
            [packageTypeKey]: packageType.id,
            [identifier]: toDelete,
          },
        });
      }

      if (toAdd.length > 0) {
        await Promise.all(
          toAdd.map((id) =>
            model.create({
              [packageTypeKey]: packageType.id,
              [identifier]: id,
            })
          )
        );
      }
    };

    if (payload?.units?.length) {
      const existingUnitPackages = await UnitPackage.findAll({
        where: { packageTypeId: packageType.id },
        attributes: ['unitId'],
      });
      await syncRecords(
        UnitPackage,
        existingUnitPackages,
        payload.units,
        'unitId',
        'packageTypeId'
      );
    }

    return packageType;
  }

  async updateFeatures(typeId: number, optionIds: number[]) {
    const existingConnections = await PackageTypeFeatures.findAll({
      where: { packageTypeId: typeId },
      attributes: ['id', 'optionId'],
    });

    const existingIds = new Set(existingConnections.map((c) => c.optionId));
    const newFeatures = optionIds.filter((id) => !existingIds.has(id));
    const removeFacilities = existingConnections.filter(
      (c) => !optionIds.includes(c.optionId)
    );

    if (newFeatures.length) {
      const validFacilities = await FilterOption.findAll({
        where: { id: { [Op.in]: newFeatures } },
        attributes: ['id'],
      });

      const validIds = validFacilities.map((o) => o.id);
      if (validIds.length) {
        await PackageTypeFeatures.bulkCreate(
          validIds.map((optionId) => ({
            packageTypeId: typeId,
            optionId,
          }))
        );
      }
    }

    if (removeFacilities.length) {
      await PackageTypeFeatures.destroy({
        where: { id: removeFacilities.map((c) => c.id) },
      });
    }
  }

  async getPackages(
    companyId: number,
    { email, userId }: IRequestUser,
    {
      name,
      page,
      pageSize,
      facilityIds,
    }: {
      name?: string;
      page?: number;
      pageSize?: number;
      facilityIds?: number[];
    }
  ) {
    let facilityList: any = [];

    const isAdmin = await this.userCompanyService.isAdmin({
      email,
      companyUserId: userId,
    });
    let keysWithView: any = [];

    if (isAdmin) {
      facilityList = await this.facilityService.getFacilitiesForAdmin();
    } else {
      facilityList = await this.permissionService.getUserFacilitiesByStage(
        email,
        'Package',
        companyId
      );
      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('Package View')
        )
        .map((facility: { id: number }) => facility.id);
    }

    const whereCondition: any = {};

    if (name) {
      whereCondition[Op.or] = [{ name: { [Op.iLike]: `%${name}%` } }];
    }

    const facilityCondition: any = {};

    if (facilityIds && facilityIds.length) {
      const filteredFacilityIds = isAdmin
        ? facilityIds
        : facilityIds.filter((id) => keysWithView.includes(id));

      facilityCondition[Op.or] = [{ id: { [Op.in]: filteredFacilityIds } }];
    }

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const { count, rows } = await StorageUnitPackage.findAndCountAll({
      where: whereCondition,
      order: [['createdAt', 'DESC']],
      attributes: {
        exclude: ['updatedAt', 'deletedAt'],
      },
      include: [
        {
          model: UnitDimension,
          as: 'unitDimension',
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
        },
        {
          model: Facility,
          where: facilityCondition,
          attributes: ['id', 'name'],
        },
        {
          model: UnitPackageType,
          as: 'packageTypes',
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
          include: [
            {
              model: StorageUnit,
              as: 'exampleUnit',
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
              include: [
                {
                  model: PricingGroup,
                  attributes: {
                    include: [
                      [
                        Sequelize.fn(
                          'ROUND',
                          Sequelize.literal('base_price / 100.0'),
                          2
                        ),
                        'basePrice',
                      ],
                    ],
                  },
                  include: [
                    {
                      model: Pricing,
                      attributes: {
                        include: [
                          [
                            Sequelize.fn(
                              'ROUND',
                              Sequelize.literal('price / 100'),
                              2
                            ),
                            'price',
                          ],
                        ],
                      },
                    },
                  ],
                },
                {
                  model: UnitFilters,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
                  include: [
                    {
                      model: Filter,
                      attributes: {
                        exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                      },
                      include: [
                        {
                          model: FilterOption,
                          attributes: {
                            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                          },
                        },
                      ],
                    },
                    {
                      model: FilterOption,
                      attributes: {
                        exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                      },
                    },
                  ],
                },
              ],
            },
            {
              model: UnitPackage,
              as: 'units',
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
            },
          ],
        },
      ],
      offset,
      limit: pageSize,
      distinct: true,
    });

    const filtered = rows.map((row) => ({
      ...row.dataValues,
      packageImage: row.packageImage ? getS3FileUrl(row.packageImage) : null,
    }));

    return {
      data: filtered,
      facilityList,
      total: count,
      currentPage: page || 1,
      totalPages: Math.ceil(count / (pageSize || 10)),
    };
  }

  async getPackageById(packageId: number) {
    const unitPackage = await StorageUnitPackage.findByPk(+packageId, {
      attributes: {
        exclude: ['createdAt', 'updatedAt', 'deletedAt', 'facilityId'],
      },
      include: [
        {
          model: UnitDimension,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
        },
        {
          model: Facility,
          attributes: ['id', 'name'],
        },
        {
          model: UnitPackageType,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
          include: [
            {
              model: StorageUnit,
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
            },
            {
              model: StorageUnitPackage,
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
            },
            {
              model: UnitPackage,
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
              include: [
                {
                  model: StorageUnit,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
                },
              ],
            },
          ],
        },
      ],
    });

    if (!unitPackage) {
      throw new NotFoundException('Package not found');
    }

    return {
      ...unitPackage.dataValues,
      packageImage: unitPackage.packageImage
        ? getS3FileUrl(unitPackage.packageImage)
        : null,
    };
  }

  async createPackage(
    { name, unitDimensionId, facilityId, types }: CreatePackageDto,
    packageImage?: Express.Multer.File
  ) {
    let image = null;
    if (packageImage) {
      image = (
        await this.dataHandlerService.uploadData([packageImage], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];
    }

    const unitPackage = await StorageUnitPackage.create({
      name,
      unitDimensionId,
      facilityId,
      packageImage: image,
    });

    types.forEach(
      async (type: any) => await this.createPackageType(unitPackage.id, type)
    );

    return unitPackage;
  }

  async updatePackage(
    packageId: number,
    payload: UpdatePackageDto,
    packageImage?: Express.Multer.File
  ) {
    const storageUnit = await StorageUnitPackage.findByPk(packageId);

    if (!storageUnit) {
      throw new NotFoundException('Storage Unit is not found');
    }

    let image = null;
    if (packageImage) {
      if (storageUnit.packageImage) {
        await this.dataHandlerService.deleteOptimizedAndOriginal(
          storageUnit.packageImage
        );
      }

      image = (
        await this.dataHandlerService.uploadData([packageImage], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];
    }

    await storageUnit.update({
      name: payload?.name || storageUnit.name,
      unitDimensionId: payload?.unitDimensionId || storageUnit.unitDimensionId,
      facilityId: payload?.facilityId || storageUnit.facilityId,
      packageImage: image || storageUnit.packageImage,
    });

    const currentPackageTypes = await UnitPackageType.findAll({
      where: { unitPackageId: packageId },
    });

    const currentPackageTypeIds = currentPackageTypes.map((type) => type.id);
    const payloadPackageTypeIds = payload.types.map(
      (type) => type.packageTypeId
    );

    const missingTypes = currentPackageTypeIds.filter(
      (id) => !payloadPackageTypeIds.includes(id)
    );

    if (missingTypes.length > 0) {
      missingTypes.forEach(async (typeId) => {
        await UnitPackageType.destroy({
          where: { id: typeId, unitPackageId: packageId },
        });
      });
    }

    if (payload?.types.length) {
      payload.types.forEach(async (type: any) => {
        return await this.updatePackageType(
          packageId,
          type.packageTypeId,
          type
        );
      });
    }

    return { message: 'Package and Package Types successfully updated.' };
  }

  async deletePackage(id: number) {
    const unitPackage = await StorageUnitPackage.findByPk(id);
    if (!unitPackage) {
      throw new NotFoundException(`Package with ID ${id} not found`);
    }

    await unitPackage.destroy().catch((error) => {
      throw new ConflictException(`Failed to delete package: ${error.message}`);
    });
  }

  async getPackageFacilityIds(packageId: number) {
    const storageUnitPackage = await StorageUnitPackage.findByPk(packageId, {
      include: [
        {
          model: Facility,
          attributes: ['id'],
        },
      ],
    });

    if (!storageUnitPackage) {
      throw new NotFoundException('Not Found');
    }

    return [storageUnitPackage.facility.id];
  }
}
