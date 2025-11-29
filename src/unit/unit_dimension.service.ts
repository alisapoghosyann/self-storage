import {
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { UnitDimension } from './entities/unit_dimensions.entity';
import { UnitDimensionsFacility } from './entities/unit_dimensions_facilities.entity';
import { Op, Sequelize } from 'sequelize';
import { errMessages } from './constants';
import { Facility } from '@/facility/entities/facilities.entity';
import { UserCompanyService } from '@/user/user-company.service';
import { PermissionService } from '@/permission/permission.service';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { StorageUnit } from './entities/storage_units.entity';
import { StorageUnitPackage } from '@/package/entities/package.entity';
import { Response } from 'express';
import { FacilityService } from '@/facility/facility.service';
import {
  CreateUnitDimensionsDto,
  UpdateUnitDimensionsDto,
} from './dtos/dimension.dto';
import { GetAllUnitSizesQueryDto } from './dtos/query.dto';

@Injectable()
export class DimensionsService {
  constructor(
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    private readonly facilityService: FacilityService
  ) {}

  async getDimensions(
    companyId: number,
    { userId, email }: IRequestUser,
    { name, page, pageSize, facilityIds }: GetAllUnitSizesQueryDto
  ) {
    let facilityList: any = [];
    let keysWithView: number[] = [];

    const isAdmin = await this.userCompanyService.isAdmin({
      email,
      companyUserId: userId,
    });

    if (isAdmin) {
      facilityList = await this.facilityService.getFacilitiesForAdmin();
    } else {
      facilityList = await this.permissionService.getUserFacilitiesByStage(
        email,
        'Unit Dimensions',
        companyId
      );

      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('Unit Dimensions View')
        )
        .map((facility: { id: number }) => facility.id);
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

    const whereCondition: any = {};
    if (name !== undefined && name !== null) {
      const searchString = `%${name}%`;

      whereCondition[Op.or] = [
        Sequelize.where(Sequelize.cast(Sequelize.col('x'), 'VARCHAR'), {
          [Op.like]: searchString,
        }),
        Sequelize.where(Sequelize.cast(Sequelize.col('y'), 'VARCHAR'), {
          [Op.like]: searchString,
        }),
        Sequelize.where(Sequelize.cast(Sequelize.col('z'), 'VARCHAR'), {
          [Op.like]: searchString,
        }),
      ];
    }

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const count = await UnitDimension.count({
      where: whereCondition,
      distinct: true,
      include: [
        {
          model: UnitDimensionsFacility,
          required: true,
          include: [
            {
              model: Facility,
              as: 'facility',
              where: facilityWhereCondition,
              required: true,
            },
          ],
        },
      ],
    });

    const rows = await UnitDimension.findAll({
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
      where: whereCondition,
      include: [
        {
          model: UnitDimensionsFacility,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Facility,
              as: 'facility',
              required: true,
              where: facilityWhereCondition,
              attributes: ['id', 'name'],
            },
          ],
        },
        {
          model: StorageUnit,
          attributes: ['id'],
        },
        {
          model: StorageUnitPackage,
          attributes: ['id'],
        },
      ],
      offset,
      limit: pageSize || 10,
      order: [['createdAt', 'DESC']],
    });

    if (!rows.length || (!isAdmin && !keysWithView.length)) {
      return {
        data: [],
        total: count,
        currentPage: Number(page),
        totalPages: Math.ceil(count / (pageSize || 10)),
        facilityList,
      };
    }

    const ids = rows.map((item) => item.id);

    const newData = await UnitDimension.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
      include: [
        {
          required: true,
          model: UnitDimensionsFacility,
          include: [
            {
              required: true,
              model: Facility,
              as: 'facility',
              attributes: ['id', 'name'],
            },
          ],
        },
      ],
    });

    const data = rows.map((row, index) => {
      const fullFacilities = newData.rows[index].unitDimensionsFacility;
      const filteredFullFacilities = !isAdmin
        ? fullFacilities.filter((fullFacility) => {
            return keysWithView.find((facilityId: number) => {
              return fullFacility.facility.id === facilityId;
            });
          })
        : fullFacilities;

      return {
        ...row.toJSON(),
        unitDimensionsFacility: filteredFullFacilities,
        inUse: !!(
          (row.storageUnit && row.storageUnit.length) ||
          (row.unitPackage && row.unitPackage.length)
        ),
        hasMoreFacilities:
          !isAdmin && filteredFullFacilities.length !== fullFacilities.length,
      };
    });

    return {
      data,
      total: count,
      currentPage: page || 1,
      totalPages: Math.ceil(count / (pageSize || 10)),
      facilityList,
    };
  }

  async getDimensionsById(dimensionsId: number) {
    const unitDimensions = await UnitDimension.findByPk(dimensionsId, {
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          model: UnitDimensionsFacility,
          as: 'unitDimensionsFacility',
          attributes: {
            exclude: [
              'createdAt',
              'updatedAt',
              'deletedAt',
              'unitDimensionsId',
              'facilityId',
            ],
          },
          include: [
            {
              model: Facility,
              attributes: ['name', 'id'],
            },
          ],
        },
      ],
    });

    if (!unitDimensions) {
      throw new NotFoundException(errMessages.notFound);
    }

    return {
      id: unitDimensions.id,
      x: unitDimensions.x,
      y: unitDimensions.y,
      z: unitDimensions.z,
      facilityList: unitDimensions.unitDimensionsFacility.map(
        (item) => item.facility
      ),
    };
  }

  async createDimensions(payload: CreateUnitDimensionsDto) {
    const unitDimensions = await UnitDimension.create({
      x: payload.x,
      y: payload.y,
      z: payload.z || undefined,
    });

    await Promise.all(
      payload.facilityIds.map((facility) =>
        UnitDimensionsFacility.create({
          facilityId: facility,
          unitDimensionsId: unitDimensions.id,
        })
      )
    );

    return unitDimensions;
  }

  async updateUnitDimensions(
    unitDimensionsId: number,
    payload: UpdateUnitDimensionsDto,
    res: Response
  ) {
    const unitDimensions = await UnitDimension.findByPk(unitDimensionsId, {
      include: [{ model: StorageUnit }, { model: StorageUnitPackage }],
    });

    if (!unitDimensions) {
      throw new NotFoundException(errMessages.notFound);
    }

    if (
      unitDimensions.storageUnit.length ||
      unitDimensions.unitPackage.length
    ) {
      const filteredStorageUnits = unitDimensions.storageUnit.map(
        (e) => e.dataValues
      );
      const filteredUnitPackages = unitDimensions.unitPackage.map(
        (e) => e.dataValues
      );

      const connectedModels: { storageUnits?: any; unitPackages?: any } = {};

      if (filteredStorageUnits.length) {
        connectedModels.storageUnits = filteredStorageUnits;
      }

      if (filteredUnitPackages.length) {
        connectedModels.unitPackages = filteredUnitPackages;
      }

      return res.status(409).json({
        message: 'Unit Dimensions are used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    if (payload.facilityIds) {
      const existingFacilities = await UnitDimensionsFacility.findAll({
        where: { unitDimensionsId },
        attributes: ['facilityId'],
      }).then((res) => res.map((item) => item.facilityId));

      const facilitiesToDelete = existingFacilities.filter(
        (id) => !payload.facilityIds.includes(id)
      );
      const facilitiesToAdd = payload.facilityIds.filter(
        (id) => !existingFacilities.includes(id)
      );

      await UnitDimensionsFacility.destroy({
        where: {
          unitDimensionsId: unitDimensionsId,
          facilityId: facilitiesToDelete,
        },
      });

      await Promise.all(
        facilitiesToAdd.map(async (item) => {
          await UnitDimensionsFacility.create({
            unitDimensionsId: unitDimensions.dataValues.id,
            facilityId: item,
          });
        })
      );
    }

    await unitDimensions.update({
      x: payload.x || unitDimensions.x,
      y: payload.y || unitDimensions.y,
      z: payload.z || unitDimensions.z,
    });

    return res.json(unitDimensions);
  }

  async deleteUnitDimensions(dimensionsId: number, res: Response) {
    const unitDimensions = await UnitDimension.findByPk(dimensionsId, {
      include: [{ model: StorageUnit }, { model: StorageUnitPackage }],
    });

    if (!unitDimensions) {
      throw new NotFoundException(errMessages.notFound);
    }

    if (
      unitDimensions.storageUnit.length ||
      unitDimensions.unitPackage.length
    ) {
      const filteredStorageUnits = unitDimensions.storageUnit.map(
        (e) => e.dataValues
      );
      const filteredUnitPackages = unitDimensions.unitPackage.map(
        (e) => e.dataValues
      );

      const connectedModels: { storageUnits?: any; unitPackages?: any } = {};

      if (filteredStorageUnits.length) {
        connectedModels.storageUnits = filteredStorageUnits;
      }

      if (filteredUnitPackages.length) {
        connectedModels.unitPackages = filteredUnitPackages;
      }

      return res.status(409).json({
        message: 'Unit Dimensions are used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    await unitDimensions.destroy().catch((error) => {
      Logger.error('Error in Delete Unit', error);
      throw new ConflictException(errMessages.failedToDelete);
    });

    return res.json({
      message: 'Successfully deleted',
    });
  }

  async getUnitDimensionsFacilityIds(unitDimensionsId: number) {
    const unitDimensions: any = await UnitDimension.findByPk(unitDimensionsId, {
      include: [
        {
          model: UnitDimensionsFacility,
          as: 'unitDimensionsFacility',
          include: [
            {
              model: Facility,
              attributes: ['id'],
            },
          ],
        },
      ],
    });

    if (!unitDimensions) {
      throw new NotFoundException('Not Found');
    }

    const facilityIds = unitDimensions.unitDimensionsFacility.map(
      (item: any) => item.facility.id
    );

    return [...new Set(facilityIds)];
  }
}
