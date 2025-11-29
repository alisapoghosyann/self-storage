import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Filter } from './entities/filter.entity';
import { FilterOption } from './entities/filter_options.entity';
import { Op } from 'sequelize';
import { FacilityFilters } from './entities/facility_filters.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { FacilityService } from '@/facility/facility.service';
import { UnitFilters } from '@/unit/entities/unit_filters.entity';
import { PackageTypeFeatures } from '@/package/entities/package_type_features.entity';
import { Response } from 'express';

import { GetAllFiltersQueryDto, UpdateFilterDto } from './filter.dto';

@Injectable()
export class FilterService {
  constructor(private readonly facilityService: FacilityService) {}

  async createFilter(
    name: string,
    isRequired: boolean,
    allowMultipleChoice: boolean,
    options: string[],
    facilityIds: number[]
  ) {
    const existingFacilityFilters = await FacilityFilters.findAll({
      where: {
        facilityId: facilityIds,
      },
      include: [
        {
          model: Filter,
          where: { name },
        },
      ],
    });

    if (existingFacilityFilters.length > 0) {
      throw new ConflictException(
        'Filter with the entered name already exists for one or more facilities'
      );
    }

    const filter = await Filter.create({
      name,
      isRequired,
      allowMultipleChoice,
    });

    await Promise.all(
      options.map((option) => {
        return FilterOption.create({
          name: option,
          filterId: filter.id,
        });
      })
    );

    await Promise.all(
      facilityIds.map((facilityId) => {
        return FacilityFilters.create({
          facilityId,
          filterId: filter.id,
        });
      })
    );

    return filter;
  }

  async getFilterById(filterId: number) {
    const filter = await Filter.findByPk(filterId, {
      attributes: ['id', 'name', 'allowMultipleChoice', 'isRequired'],
      include: [
        { model: FilterOption, attributes: ['id', 'name'] },
        {
          model: FacilityFilters,
          as: 'facilityFilters',
          attributes: ['id'],
          required: true,
          include: [
            { model: Facility, attributes: ['id', 'name'], required: true },
          ],
        },
      ],
    });

    if (!filter) {
      throw new NotFoundException('Filter not Found');
    }

    return filter;
  }

  async getFilters({
    name,
    facilityIds,
    page = 1,
    pageSize = 10,
  }: GetAllFiltersQueryDto) {
    const whereCondition: any = {};
    if (name) {
      whereCondition[Op.or] = [{ name: { [Op.iLike]: `%${name}%` } }];
    }

    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      facilityWhereCondition[Op.or] = [{ id: { [Op.in]: facilityIds } }];
    }

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const count = await Filter.count({
      where: whereCondition,
      distinct: true,
      include: [
        {
          model: FilterOption,
        },
        {
          model: FacilityFilters,
          required: !!facilityIds?.length,
          include: [
            {
              model: Facility,
              as: 'facility',
              where: facilityWhereCondition,
              required: !!facilityIds?.length,
            },
          ],
        },
      ],
    });

    const rows = await Filter.findAll({
      where: whereCondition,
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
          include: [
            {
              model: PackageTypeFeatures,
              attributes: ['id'],
              separate: true,
            },
          ],
        },
        {
          model: FacilityFilters,
          attributes: ['id'],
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
        {
          model: UnitFilters,
          attributes: ['id'],
          separate: true,
        },
      ],
      offset,
      limit: pageSize,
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

    const ids = rows.map((item) => item.id);

    const newData = await Filter.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
      include: [
        {
          required: true,
          model: FacilityFilters,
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
      const fullFacilities = newData.rows[index].facilityFilters;

      const json = row.toJSON();

      const inUse = !!(
        row.unitFilters.length ||
        row?.filterOptions?.some((option) => option.packageTypeFeatures?.length)
      );

      return {
        ...json,
        facilityFilters: fullFacilities,
        inUse,
      };
    });

    return {
      data,
      total: count,
      facilityList,
      currentPage: page || 1,
      totalPages: Math.ceil(count / (pageSize || 10)),
    };
  }

  async updateFilter(
    filterId: number,
    {
      name,
      isRequired,
      allowMultipleChoice,
      options,
      facilityIds,
    }: UpdateFilterDto,
    res: Response
  ) {
    const filter = await Filter.findByPk(filterId, {
      include: [
        { model: UnitFilters },
        { model: FilterOption, include: [{ model: PackageTypeFeatures }] },
      ],
    });

    if (!filter) {
      throw new Error(`Filter with ID ${filterId} not found.`);
    }

    if (
      filter.unitFilters.length ||
      filter?.filterOptions?.some(
        (option) => option.packageTypeFeatures?.length
      )
    ) {
      const connectedModels: { unitFilters?: any; filterOptions?: any } = {};

      const filteredUnitFilters = filter.unitFilters.map(
        (filter) => filter.dataValues
      );
      const filteredOptions = filter.filterOptions
        .map((option) => ({
          id: option.id,
          packageTypeFeatures: option.packageTypeFeatures,
        }))
        .filter((option) => option.packageTypeFeatures.length);

      if (filteredUnitFilters.length) {
        connectedModels.unitFilters = filteredUnitFilters;
      }

      if (filteredOptions.length) {
        connectedModels.filterOptions = filteredOptions;
      }

      return res.status(409).json({
        message: 'Filter is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    if (name) {
      const filterWithEnteredName = await Filter.findOne({ where: { name } });

      if (filterWithEnteredName && filterWithEnteredName.id !== filter.id) {
        throw new ConflictException(
          'Filter with entered name is already exist'
        );
      }
    }

    await filter.update({
      name,
      isRequired,
      allowMultipleChoice,
    });

    if (facilityIds && facilityIds.length) {
      await this.updateFacilities(filterId, facilityIds);
    }

    if (options && options.length) {
      try {
        await this.updateOptions(filterId, options);
      } catch (error) {
        console.error('Error updating filter options:', error);
      }
    }

    return res.json({ message: 'Filters successfully updated.' });
  }

  async updateFacilities(filterId: number, facilityIds: number[]) {
    const existingConnections = await FacilityFilters.findAll({
      where: { filterId },
      attributes: ['id', 'facilityId'],
    });

    const existingIds = new Set(existingConnections.map((c) => c.facilityId));
    const newFacilities = facilityIds.filter((id) => !existingIds.has(id));
    const removeFacilities = existingConnections.filter(
      (c) => !facilityIds.includes(c.facilityId)
    );

    if (newFacilities.length) {
      const validFacilities = await Facility.findAll({
        where: { id: newFacilities },
        attributes: ['id'],
      });

      const validIds = validFacilities.map((f) => f.id);
      if (validIds.length) {
        await FacilityFilters.bulkCreate(
          validIds.map((facilityId) => ({ filterId, facilityId }))
        );
      }
    }

    if (removeFacilities.length) {
      await FacilityFilters.destroy({
        where: { id: removeFacilities.map((c) => c.id) },
      });
    }
  }

  async updateOptions(filterId: number, options: string[]) {
    const existingOptions = await FilterOption.findAll({
      where: { filterId },
      attributes: ['id', 'name'],
    });

    const existingNames = new Set(existingOptions.map((o) => o.name));
    const newOptions = options.filter((name) => !existingNames.has(name));
    const removeOptions = existingOptions.filter(
      (o) => !options.includes(o.name)
    );

    if (newOptions.length) {
      await FilterOption.bulkCreate(
        newOptions.map((name) => ({ filterId, name }))
      );
    }

    if (removeOptions.length) {
      await FilterOption.destroy({
        where: { id: removeOptions.map((o) => o.id) },
      });
    }
  }

  async deleteFilter(
    filterId: number,
    res: Response
  ): Promise<void | Response> {
    const filter = await Filter.findByPk(filterId, {
      include: [
        { model: UnitFilters },
        { model: FilterOption, include: [{ model: PackageTypeFeatures }] },
      ],
    });

    if (!filter) {
      throw new NotFoundException(`Filter with ID ${filterId} not found`);
    }

    if (
      filter.unitFilters.length ||
      filter?.filterOptions?.some(
        (option) => option.packageTypeFeatures?.length
      )
    ) {
      const connectedModels: { unitFilters?: any; filterOptions?: any } = {};

      const filteredUnitFilters = filter.unitFilters.map(
        (filter) => filter.dataValues
      );
      const filteredOptions = filter.filterOptions
        .map((option) => ({
          id: option.id,
          packageTypeFeatures: option.packageTypeFeatures,
        }))
        .filter((option) => option.packageTypeFeatures.length);

      if (filteredUnitFilters.length) {
        connectedModels.unitFilters = filteredUnitFilters;
      }

      if (filteredOptions.length) {
        connectedModels.filterOptions = filteredOptions;
      }

      return res.status(409).json({
        message: 'Filter is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    await filter.destroy().catch((error) => {
      throw new ConflictException(`Failed to delete filter: ${error.message}`);
    });

    return res.json({ message: 'Filters successfully deleted.' });
  }

  async getFilterFacilityIds(filterId: number) {
    const filter = await Filter.findByPk(filterId, {
      include: [
        {
          as: 'facilityFilters',
          model: FacilityFilters,
          include: [{ model: Facility, attributes: ['id'] }],
        },
      ],
    });

    if (!filter) {
      throw new NotFoundException('Not Found');
    }

    return filter.facilityFilters.map((item) => item.facility.id) || [];
  }
}
