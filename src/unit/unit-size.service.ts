import { Facility } from '@/facility/entities/facilities.entity';
import { FacilityUnitSize } from './entities/facility_unit_sizes.entity';
import { UnitSize } from './entities/unit_size.entity';
import {
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Op } from 'sequelize';
import { errMessages } from './constants';
import { UserCompanyService } from '@/user/user-company.service';
import { PermissionService } from '@/permission/permission.service';
import { IRequestUser } from '@/auth/interfaces/request-user.type';

import { FacilityService } from '@/facility/facility.service';
import { GetAllUnitSizesQueryDto } from './dtos/query.dto';

@Injectable()
export class UnitSizeService {
  constructor(
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    private readonly facilityService: FacilityService
  ) {}

  async getUnitSizes(
    companyId: number,
    { email, userId }: IRequestUser,
    { facilityIds, name, page, pageSize }: GetAllUnitSizesQueryDto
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
        'Unit Size',
        companyId
      );

      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('Unit Size View')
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

    const count = await UnitSize.count({
      where: whereCondition,
      distinct: true,
      include: [
        {
          model: FacilityUnitSize,
          required: true,
          include: [
            {
              model: Facility,
              as: 'facility',
              where: facilityCondition,
              required: true,
            },
          ],
        },
      ],
    });

    const rows = await UnitSize.findAll({
      where: whereCondition,
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
      include: [
        {
          model: FacilityUnitSize,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Facility,
              required: true,
              as: 'facility',
              where: facilityCondition,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
            },
          ],
        },
      ],
      offset,
      limit: pageSize || 10,
    });

    const ids = rows.map((item) => item.id);

    const newData = await UnitSize.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          required: true,
          model: FacilityUnitSize,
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

    if (!rows.length) {
      return {
        data: [],
        total: count,
        currentPage: Number(page),
        totalPages: Math.ceil(count / (pageSize || 10)),
        facilityList,
      };
    }

    const data = rows.map((row, index) => {
      const fullFacilities = newData.rows[index].facilityUnitSize;
      const filteredFullFacilities = !isAdmin
        ? fullFacilities.filter((fullFacility) =>
            keysWithView.find(
              (facilityId: number) => fullFacility.facility.id === facilityId
            )
          )
        : fullFacilities;

      return {
        ...row.toJSON(),
        facilityUnitSize: filteredFullFacilities,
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

  async getUnitSizeById(unitSizeId: number): Promise<UnitSize> {
    const unitSize = await UnitSize.findByPk(+unitSizeId, {
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          model: FacilityUnitSize,
          as: 'facilityUnitSize',
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Facility,
              attributes: ['id', 'name'],
            },
          ],
        },
      ],
    });

    if (!unitSize) {
      throw new NotFoundException(errMessages.notFound);
    }

    return unitSize;
  }

  async createUnitSize({
    name,
    min_size_sqft,
    max_size_sqft,
    facilityIds,
  }: {
    name: string;
    min_size_sqft: number;
    max_size_sqft: number;
    facilityIds: number[];
  }) {
    const unitSize = await UnitSize.create({
      name,
      min_size_sqft,
      max_size_sqft,
    });

    await Promise.all(
      facilityIds.map((id) => {
        FacilityUnitSize.create({
          facilityId: id,
          unitSizeId: unitSize.id,
        });
      })
    );

    return unitSize;
  }

  async updateUnitSize(
    unitSizeId: number,
    {
      name,
      min_size_sqft,
      max_size_sqft,
      facilityIds,
    }: {
      name?: string;
      min_size_sqft?: number;
      max_size_sqft?: number;
      facilityIds: number[];
    },
    userData: IRequestUser,
    companyId: number
  ) {
    if (name) {
      await UnitSize.update(
        { name, min_size_sqft, max_size_sqft },
        { where: { id: unitSizeId } }
      );
    }

    if (facilityIds) {
      const existingConnections = await FacilityUnitSize.findAll({
        where: {
          unitSizeId,
        },
        attributes: ['id', 'facilityId'],
      });

      const existingConnectionIds = new Set(
        existingConnections.map((c) => +c.facilityId)
      );

      const newFacilities = facilityIds.filter(
        (facilityId) => !existingConnectionIds.has(+facilityId)
      );

      const connectionsToCreate = newFacilities.map((facilityId) => ({
        unitSizeId,
        facilityId: +facilityId,
      }));

      const connectionsToRemove = existingConnections.filter(
        (facility) => !facilityIds.includes(facility.facilityId)
      );

      if (connectionsToRemove.length > 0) {
        await FacilityUnitSize.destroy({
          where: {
            id: connectionsToRemove.map((c) => c.id),
          },
        });
      }

      if (connectionsToCreate.length > 0) {
        await FacilityUnitSize.bulkCreate(connectionsToCreate);
      }
    }

    return { message: 'Facility unit sizes successfully updated.' };
  }

  async deleteUnitSize(id: number) {
    const unitSize = await UnitSize.findByPk(id);
    if (!unitSize) {
      throw new NotFoundException(`Facility with ID ${id} not found`);
    }

    await unitSize.destroy().catch((error) => {
      Logger.error('Error in Delete Unit Size', error);
      throw new ConflictException(errMessages.failedToDelete);
    });
  }

  async getUnitSizeFacilityIds(unitId: number) {
    const unitSize: any = await UnitSize.findByPk(unitId, {
      include: [
        {
          model: FacilityUnitSize,
          as: 'facilityUnitSize',
          include: [
            {
              model: Facility,
              attributes: ['id'],
            },
          ],
        },
      ],
    });

    if (!unitSize) {
      throw new NotFoundException('Not Found');
    }

    const facilityIds = unitSize.facilityUnitSize.map(
      (item: any) => item.facility.id
    );
    return [...new Set(facilityIds)];
  }
}
