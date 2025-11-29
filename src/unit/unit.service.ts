import { Facility } from '@/facility/entities/facilities.entity';
import { StorageUnit } from './entities/storage_units.entity';
import {
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Op } from 'sequelize';
import { PricingGroup } from '@/pricing/entities/pricing_group.entity';
import { Pricing } from '@/pricing/entities/pricing.entity';
import { errMessages } from './constants';
import { UnitDimension } from './entities/unit_dimensions.entity';
import { UserCompanyService } from '@/user/user-company.service';
import { UnitFilters } from './entities/unit_filters.entity';
import { Filter } from '@/filter/entities/filter.entity';
import { FilterOption } from '@/filter/entities/filter_options.entity';
import { PermissionService } from '@/permission/permission.service';
import { UnitSize } from './entities/unit_size.entity';
import { Sequelize } from 'sequelize-typescript';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { UnitPackageType } from '@/package/entities/package_type.entity';
import { UnitPackage } from '@/package/entities/unit_package.entity';
import { Response } from 'express';
import { PricingService } from '@/pricing/pricing.service';
import { FacilityFilters } from '@/filter/entities/facility_filters.entity';
import { FacilityUnitSize } from './entities/facility_unit_sizes.entity';
import { FacilityService } from '@/facility/facility.service';
import { CreateUnitDto, UpdateUnitDto } from './dtos/unit.dto';
import { GetAllUnitsQueryDto } from './dtos/query.dto';

@Injectable()
export class UnitService {
  constructor(
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    private readonly pricingService: PricingService,
    private readonly facilityService: FacilityService
  ) {}

  async getFilterAndMaxPriceData({ facilityIds }: { facilityIds?: number[] }) {
    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      facilityWhereCondition[Op.or] = [{ id: { [Op.in]: facilityIds } }];
    }

    const maxPrice = await this.pricingService.getMaxPricing();
    const unitSizes = await UnitSize.findAll({
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
      include: [
        {
          model: FacilityUnitSize,
          required: true,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Facility,
              required: true,
              as: 'facility',
              where: facilityWhereCondition,
              attributes: ['id', 'name'],
            },
          ],
        },
      ],
    });

    const filters = await Filter.findAll({
      order: [['createdAt', 'DESC']],
      attributes: [
        'id',
        'createdAt',
        'name',
        'allowMultipleChoice',
        'isRequired',
      ],
      include: [
        {
          model: FilterOption,
          attributes: ['id', 'name'],
        },
        {
          model: FacilityFilters,
          attributes: ['id'],
          required: true,
          include: [
            {
              model: Facility,
              as: 'facility',
              where: facilityWhereCondition,
              required: !!facilityIds?.length,
              attributes: ['id', 'name'],
            },
          ],
        },
      ],
    });

    return {
      maxPrice,
      unitSizes,
      filters,
    };
  }

  getUnitData(data: any) {
    return data.map((unit: any) => {
      const item = { ...unit.toJSON() };

      item.filters = item.filters.reduce((acc: any, elem: any) => {
        const currentFilter = acc.find(
          (e: any) => e.filterId === elem.filterId
        );
        if (currentFilter) {
          currentFilter.selectedOptions.push(elem.option);
        } else {
          const { option, ...rest } = elem;
          acc.push({
            ...rest,
            selectedOptions: [option],
          });
        }

        return acc;
      }, []);

      return {
        ...item,
      };
    });
  }

  async updateUnitFilters(
    unitId: number,
    filters: { filterId: number; selectedOptions: number[] }[]
  ) {
    const existingFilters = await UnitFilters.findAll({
      where: { unitId },
    });

    const existingSet = new Set(
      existingFilters.map((uf) => `${uf.filterId}-${uf.optionId}`)
    );

    const newSet = new Set(
      filters.flatMap(({ filterId, selectedOptions }) =>
        selectedOptions.map((optionId) => `${filterId}-${optionId}`)
      )
    );

    const toDelete = existingFilters
      .filter((uf) => !newSet.has(`${uf.filterId}-${uf.optionId}`))
      .map((uf) => uf.id);

    const toAdd = filters.flatMap(({ filterId, selectedOptions }) =>
      selectedOptions
        .filter((optionId) => !existingSet.has(`${filterId}-${optionId}`))
        .map((optionId) => ({
          filterId,
          optionId,
          unitId,
        }))
    );

    if (toDelete.length) {
      await UnitFilters.destroy({ where: { id: toDelete } });
    }
    if (toAdd.length) {
      await UnitFilters.bulkCreate(toAdd);
    }
  }

  async getUnit(
    companyId: number,
    { email, userId }: IRequestUser,
    {
      name,
      page,
      pageSize,
      facilityIds,
      maxPrice,
      minPrice,
      filters,
      sizes,
      dimensionId,
    }: GetAllUnitsQueryDto,
    withoutPagination: boolean
  ) {
    let facilityList: any = [];
    let keysWithView: any = [];

    const whereCondition: any = {};

    const isAdmin = await this.userCompanyService.isAdmin({
      email,
      companyUserId: userId,
    });

    if (isAdmin) {
      facilityList = await this.facilityService.getFacilitiesForAdmin();
    } else {
      facilityList = await this.permissionService.getUserFacilitiesByStage(
        email,
        'Unit',
        companyId
      );

      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('Unit View')
        )
        .map((facility: { id: number }) => facility.id);
    }

    if (name) {
      whereCondition[Op.or] = [{ name: { [Op.iLike]: `%${name}%` } }];
    }

    if (withoutPagination) {
      whereCondition.rentable = true;
    }

    if (dimensionId) {
      whereCondition.unitDimensionsId = dimensionId;
    }

    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      const filteredFacilityIds = isAdmin
        ? facilityIds
        : facilityIds.filter((id) => keysWithView.includes(id));

      facilityWhereCondition[Op.or] = [
        { id: { [Op.in]: filteredFacilityIds } },
      ];
    }

    const filterWhereCondition: any = {};
    if (filters) {
      filterWhereCondition.optionId = { [Op.in]: filters };
    }

    const priceWhereCondition: any = {};
    if (minPrice || maxPrice) {
      const minPriceFiltered = minPrice ? minPrice * 100 : null;
      const maxPriceFiltered = maxPrice ? maxPrice * 100 : null;

      if (minPriceFiltered !== null && maxPriceFiltered !== null) {
        priceWhereCondition.price = {
          [Op.between]: [minPriceFiltered, maxPriceFiltered],
        };
      } else if (minPriceFiltered !== null) {
        priceWhereCondition.price = { [Op.gte]: minPriceFiltered };
      } else if (maxPriceFiltered !== null) {
        priceWhereCondition.price = { [Op.lte]: maxPriceFiltered };
      }
    }

    const sizeWhereCondition: any = {};

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const filteredFilters = await UnitFilters.findAll({
      attributes: ['id'],
      include: [
        {
          model: Filter,
          attributes: ['name', 'id'],
        },
      ],
    });

    const filtersData = Array.from(
      new Map(
        filteredFilters
          .map((unitFilter) => unitFilter.filter)
          .filter(Boolean)
          .map((filter) => [filter.id, filter])
      ).values()
    );

    const { count, rows } = await StorageUnit.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ['updatedAt', 'deletedAt'],
      },
      include: [
        {
          model: Facility,
          where: facilityWhereCondition,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: PricingGroup,
          required: !!maxPrice || !!minPrice,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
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
              where: priceWhereCondition,
              required: !!maxPrice || !!minPrice,
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                include: [
                  [
                    Sequelize.fn('ROUND', Sequelize.literal('price / 100'), 2),
                    'price',
                  ],
                ],
              },
            },
          ],
        },
        {
          model: UnitDimension,
          where: sizeWhereCondition,
          required: !!sizes,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: UnitFilters,
          where: filterWhereCondition,
          required: !!filters,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Filter,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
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
      order: [['createdAt', 'DESC']],
      offset: withoutPagination ? 0 : offset,
      limit: withoutPagination ? 10000 : pageSize,
      distinct: true,
    });

    const filterList = await Filter.findAll({
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          model: FilterOption,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
        },
        {
          where: facilityWhereCondition,
          model: FacilityFilters,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
        },
      ],
    });

    const data = this.getUnitData(rows);

    if (!rows.length) {
      return {
        data,
        total: count,
        filtersData,
        currentPage: Number(page),
        totalPages: Math.ceil(count / (pageSize || 10)),
        facilityList,
        filterList,
      };
    }

    return {
      data,
      total: count,
      currentPage: page || 1,
      filtersData,
      totalPages: Math.ceil(count / (pageSize || 10)),
      facilityList,
      filterList,
    };
  }

  async getWebsiteUnits(
    companyId: number,
    {
      name,
      page,
      pageSize,
      facilityIds,
      maxPrice,
      minPrice,
      filters,
      sizes,
    }: GetAllUnitsQueryDto,
    withoutPagination: boolean
  ) {
    const whereCondition: any = {};

    if (name) {
      whereCondition[Op.or] = [{ name: { [Op.iLike]: `%${name}%` } }];
    }

    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      facilityWhereCondition[Op.or] = [{ id: { [Op.in]: facilityIds } }];
    }

    const filterWhereCondition: any = {};
    if (filters) {
      filterWhereCondition.optionId = { [Op.in]: filters };
    }

    const priceWhereCondition: any = {};
    if (minPrice || maxPrice) {
      const minPriceFiltered = minPrice ? minPrice * 100 : null;
      const maxPriceFiltered = maxPrice ? maxPrice * 100 : null;

      if (minPriceFiltered !== null && maxPriceFiltered !== null) {
        priceWhereCondition.price = {
          [Op.between]: [minPriceFiltered, maxPriceFiltered],
        };
      } else if (minPriceFiltered !== null) {
        priceWhereCondition.price = { [Op.gte]: minPriceFiltered };
      } else if (maxPriceFiltered !== null) {
        priceWhereCondition.price = { [Op.lte]: maxPriceFiltered };
      }
    }

    const offset = ((page || 1) - 1) * (pageSize || 6);

    const filteredFilters = await UnitFilters.findAll({
      attributes: ['id'],
      include: [
        {
          model: Filter,
          attributes: ['name', 'id'],
        },
      ],
    });

    const filtersData = Array.from(
      new Map(
        filteredFilters
          .map((unitFilter) => unitFilter.filter)
          .filter(Boolean)
          .map((filter) => [filter.id, filter])
      ).values()
    );

    const { count, rows } = await StorageUnit.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ['updatedAt', 'deletedAt'],
      },
      include: [
        {
          model: Facility,
          where: facilityWhereCondition,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: PricingGroup,
          required: !!maxPrice || !!minPrice,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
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
              where: priceWhereCondition,
              required: !!maxPrice || !!minPrice,
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                include: [
                  [
                    Sequelize.fn('ROUND', Sequelize.literal('price / 100'), 2),
                    'price',
                  ],
                ],
              },
            },
          ],
        },
        {
          model: UnitDimension,
          required: !!sizes,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: UnitFilters,
          where: filterWhereCondition,
          required: !!filters,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Filter,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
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
      order: [['createdAt', 'DESC']],
      offset: withoutPagination ? 0 : offset,
      limit: withoutPagination ? 10000 : pageSize,
      distinct: true,
    });

    const filterList = await Filter.findAll({
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          model: FilterOption,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
        },
        {
          where: facilityWhereCondition,
          model: FacilityFilters,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
        },
      ],
    });

    const data = this.getUnitData(rows);

    if (!rows.length) {
      return {
        data,
        total: count,
        filtersData,
        currentPage: Number(page),
        totalPages: Math.ceil(count / (pageSize || 10)),
        filterList,
      };
    }

    return {
      data,
      total: count,
      currentPage: page || 1,
      filtersData,
      totalPages: Math.ceil(count / (pageSize || 10)),
      filterList,
    };
  }

  async getUnitById(unitId: number): Promise<StorageUnit> {
    const unit = await StorageUnit.findByPk(unitId, {
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          model: Facility,
          as: 'facility',
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: PricingGroup,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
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
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                include: [
                  [
                    Sequelize.fn('ROUND', Sequelize.literal('price / 100'), 2),
                    'price',
                  ],
                ],
              },
            },
          ],
        },
        {
          model: UnitDimension,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },

        {
          model: UnitFilters,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Filter,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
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
    });

    if (!unit) {
      throw new NotFoundException(errMessages.notFound);
    }

    const data = this.getUnitData([unit]);

    return data;
  }

  async getFilteredUnits(
    facilityId: number,
    unitSizeId?: number,
    pricingGroupId?: number,
    filters?: number[],
    dimensionId?: number
  ) {
    const filterWhereCondition: any = {};
    if (filters) {
      filterWhereCondition.optionId = { [Op.in]: filters };
    }

    const pricingGroupData = await PricingGroup.findByPk(pricingGroupId, {
      include: [{ model: Pricing }],
    });

    if (!pricingGroupData) {
      throw new NotFoundException('Pricing group not found');
    }

    const prices = pricingGroupData.pricing.map(
      (pricingData) => pricingData.price
    );

    const priceWhereCondition: any = {};
    if (prices && prices.length) {
      priceWhereCondition.price = { [Op.in]: prices };
    }

    const sizeWhereCondition: any = {};
    if (unitSizeId) {
      const unitSizes = await UnitSize.findAll({
        where: {
          id: unitSizeId,
        },
        attributes: ['min_size_sqft', 'max_size_sqft'],
      });

      if (unitSizes.length) {
        const minSqftValues = unitSizes.map((size) => size.min_size_sqft);
        const maxSqftValues = unitSizes.map((size) => size.max_size_sqft);

        const globalMin = Math.min(...minSqftValues);
        const globalMax = Math.max(...maxSqftValues);

        sizeWhereCondition[Op.and] = [
          Sequelize.literal(
            `("unitDimensions"."x" * "unitDimensions"."y") BETWEEN ${globalMin} AND ${globalMax}`
          ),
        ];
      }
    }

    if (dimensionId) {
      sizeWhereCondition.id = dimensionId;
    }

    const { rows } = await StorageUnit.findAndCountAll({
      attributes: ['id', 'name'],
      include: [
        {
          model: PricingGroup,
          required: !!prices,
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
              where: priceWhereCondition,
              required: !!prices,
              attributes: {
                include: [
                  [
                    Sequelize.fn('ROUND', Sequelize.literal('price / 100'), 2),
                    'price',
                  ],
                ],
              },
            },
          ],
        },
        {
          model: UnitDimension,
          where: sizeWhereCondition,
          required: !!unitSizeId,
          attributes: ['x', 'y'],
        },
        {
          model: UnitFilters,
          where: filterWhereCondition,
          required: !!filters,
          attributes: ['optionId'],
        },
        { model: Facility, required: true, where: { id: facilityId } },
      ],
      distinct: true,
    });

    return rows;
  }

  async createUnit({
    name,
    facilityId,
    pricingGroupId,
    unitDimensionsId,
    rentable,
    rentableReason,
    width,
    height,
    filters,
  }: CreateUnitDto) {
    const existingUnit = await StorageUnit.findOne({
      where: {
        name,
        facilityId,
      },
    });

    if (existingUnit) {
      return existingUnit;
    }

    const unit = await StorageUnit.create({
      name,
      doorWidth: width,
      doorHeight: height,
      facilityId,
      rentable,
      rentableReason,
      pricingGroupId,
      unitDimensionsId,
    });

    await Promise.all(
      filters.flatMap((filter) =>
        filter.selectedOptions.map((option) =>
          UnitFilters.create({
            filterId: filter.filterId,
            optionId: option,
            unitId: unit.id,
          })
        )
      )
    );

    return unit;
  }

  async updateUnit(
    unitId: number,
    {
      name,
      facilityId,
      pricingGroupId,
      unitDimensionsId,
      rentable,
      rentableReason,
      width,
      height,
      filters,
    }: UpdateUnitDto,
    { userId, email }: { userId: number; email: string },
    res: Response
  ) {
    const unit = await StorageUnit.findByPk(unitId, {
      include: [{ model: UnitPackage }, { model: UnitPackageType }],
    });

    if (!unit) {
      throw new NotFoundException(errMessages.notFound);
    }

    if (unit.unitPackages.length || unit.unitPackageTypes.length) {
      const connectedModels: { unitPackages?: any; unitPackageTypes?: any } =
        {};

      const filteredUnitPackages = unit.unitPackages.map((e) => e.dataValues);
      const filteredUnitPackageTypes = unit.unitPackageTypes.map(
        (e) => e.dataValues
      );

      if (filteredUnitPackages.length) {
        connectedModels.unitPackages = filteredUnitPackages;
      }

      if (filteredUnitPackageTypes.length) {
        connectedModels.unitPackageTypes = filteredUnitPackageTypes;
      }

      return res.status(409).json({
        message: 'Unit is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    const isAdmin = await this.userCompanyService.isAdmin({
      companyUserId: userId,
      email,
    });

    await unit.update({
      name,
      doorWidth: width,
      doorHeight: height,
      rentable,
      facilityId: isAdmin ? facilityId : unit.facilityId,
      unitDimensionsId,
      rentableReason,
      pricingGroupId: pricingGroupId,
    });

    await this.updateUnitFilters(+unitId, filters);

    return res.json(unit);
  }

  async deleteUnit(id: number, res: Response) {
    const unit = await StorageUnit.findByPk(id, {
      include: [{ model: UnitPackageType }, { model: UnitPackage }],
    });

    if (!unit) {
      throw new NotFoundException(errMessages.notFound);
    }

    if (unit.unitPackages.length || unit.unitPackageTypes.length) {
      const connectedModels: { unitPackages?: any; unitPackageTypes?: any } =
        {};

      const filteredUnitPackages = unit.unitPackages.map((e) => e.dataValues);
      const filteredUnitPackageTypes = unit.unitPackageTypes.map(
        (e) => e.dataValues
      );

      if (filteredUnitPackages.length) {
        connectedModels.unitPackages = filteredUnitPackages;
      }

      if (filteredUnitPackageTypes.length) {
        connectedModels.unitPackageTypes = filteredUnitPackageTypes;
      }

      return res.status(409).json({
        message: 'Unit is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    await unit.destroy().catch((error) => {
      Logger.error('Error in Delete Unit', error);
      throw new ConflictException(errMessages.failedToDelete);
    });

    return res.json();
  }

  async getUnitFacilityIds(unitId: number) {
    const unit: any = await StorageUnit.findByPk(unitId, {
      include: [
        {
          model: Facility,
          attributes: ['id'],
        },
      ],
    });

    if (!unit) {
      throw new NotFoundException('Not Found');
    }

    return [unit.facility.id];
  }
}
