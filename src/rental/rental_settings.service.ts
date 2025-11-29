import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { Fee } from '@/fee/entities/fee.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { PermissionService } from '@/permission/permission.service';
import { UserCompanyService } from '@/user/user-company.service';
import { Op } from 'sequelize';
import { RentalSettingsFees } from '@/fee/entities/rental_settings_fees.entity';
import { FacilityService } from '@/facility/facility.service';
import { RentalSettings } from './entities/rental_settings.entity';
import { RentalSettingsFacilities } from './entities/rental_settings_facilities.entity';
import {
  ICreateRentalSettings,
  IEditRentalSettings,
} from './interfaces/rental_settings.interface';
import { IGetAllRentalsQuery } from './interfaces/rental.interface';

@Injectable()
export class RentalSettingsService {
  constructor(private readonly facilityService: FacilityService) {}

  async get(rentalSettingId: number) {
    const rentalSettings = await RentalSettings.findByPk(rentalSettingId, {
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          model: RentalSettingsFacilities,
          attributes: {
            exclude: [
              'createdAt',
              'updatedAt',
              'deletedAt',
              'facilityId',
              'rentalSettingsId',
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

    if (!rentalSettings) {
      throw new NotFoundException('Rental settings not found');
    }

    return {
      ...rentalSettings.toJSON(),
      facilityList: rentalSettings.rentalSettingsFacilities.map(
        (item) => item.facility
      ),
    };
  }

  async getAll({ page, pageSize, facilityIds }: IGetAllRentalsQuery) {
    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      facilityWhereCondition[Op.or] = [{ id: { [Op.in]: facilityIds } }];
    }

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const count = await RentalSettings.count({
      distinct: true,
      include: [
        {
          model: RentalSettingsFees,
        },
        {
          model: RentalSettingsFacilities,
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

    const rows = await RentalSettings.findAll({
      order: [['createdAt', 'DESC']],
      attributes: [
        'id',
        'createdAt',
        'invoiceTiming',
        'lateFeeTiming',
        'billing_cycle',
      ],
      include: [
        { model: Fee },
        {
          model: RentalSettingsFacilities,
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
        { model: RentalSettingsFees },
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
    const newData = await RentalSettings.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: [
        'id',
        'createdAt',
        'invoiceTiming',
        'lateFeeTiming',
        'billing_cycle',
      ],
      include: [
        {
          required: true,
          model: RentalSettingsFacilities,
          include: [
            {
              required: true,
              model: Facility,
              as: 'facility',
              attributes: ['id', 'name'],
            },
          ],
        },
        { model: Fee },
      ],
    });

    const data = rows.map((row, index) => {
      const fullFacilities = newData.rows[index].rentalSettingsFacilities;

      return {
        ...row.toJSON(),
        inUse: !!row?.rentalSettingsFees?.length,
        hasMoreFacilities:
          row.rentalSettingsFacilities.length !== fullFacilities.length,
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

  async create({
    lastFeeId,
    invoiceTiming,
    facilityIds,
    feeIds,
    billing_cycle,
  }: ICreateRentalSettings) {
    const newRentalSetting = await RentalSettings.create({
      lastFeeId,
      invoiceTiming,

      billing_cycle,
    });

    await Promise.all(
      facilityIds.map((facilityId) => {
        return RentalSettingsFacilities.create({
          facilityId,
          feeId: newRentalSetting.id,
        });
      })
    );

    if (feeIds && feeIds.length) {
      await Promise.all(
        feeIds.map(async (feeId) => {
          await RentalSettingsFees.create({
            feeId,
            rentalSettingsId: newRentalSetting.id,
          });
        })
      );
    }

    return {
      message: 'Rental Settings Created',
    };
  }

  async update(
    rentalSettingsId: number,
    {
      lastFeeId,
      invoiceTiming,
      facilityIds,
      feeIds,
      billing_cycle,
    }: IEditRentalSettings
  ) {
    const rentalSettings = await RentalSettings.findByPk(rentalSettingsId, {
      include: [{ model: RentalSettingsFees }],
    });

    if (!rentalSettings) {
      throw new NotFoundException('Rental settings not found');
    }

    await rentalSettings.update({
      lastFeeId: lastFeeId || rentalSettings.lastFeeId,
      invoiceTiming: invoiceTiming || rentalSettings.invoiceTiming,
      billing_cycle: billing_cycle || rentalSettings.billing_cycle,
    });

    if (feeIds && feeIds.length) {
      await this.updateFees(rentalSettingsId, feeIds);
    }

    if (facilityIds && facilityIds.length) {
      await this.updateFacilities(rentalSettingsId, facilityIds);
    }

    return { message: 'Rental Settings successfully updated.' };
  }

  async delete(rentalSettingsId: number) {
    const rentalSettings = await RentalSettingsFees.findByPk(rentalSettingsId);

    if (!rentalSettings) {
      throw new NotFoundException('Rental settings not found');
    }

    await rentalSettings.destroy().catch((error) => {
      if (error) throw new ConflictException('Error during fee delete');
    });

    return {
      message: 'Rental Settings Deleted',
    };
  }

  async updateFacilities(rentalSettingsId: number, facilityIds: number[]) {
    const existingConnections = await RentalSettingsFacilities.findAll({
      where: { rentalSettingsId },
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
        await RentalSettingsFacilities.bulkCreate(
          validIds.map((facilityId) => ({ rentalSettingsId, facilityId }))
        );
      }
    }

    if (removeFacilities.length) {
      await RentalSettingsFacilities.destroy({
        where: { id: removeFacilities.map((c) => c.id) },
      });
    }
  }

  async updateFees(rentalSettingsId: number, feeIds: number[]) {
    const existingConnections = await RentalSettingsFees.findAll({
      where: { rentalSettingsId },
      attributes: ['id', 'feeId'],
    });

    const existingIds = new Set(existingConnections.map((c) => c.feeId));
    const newFees = feeIds.filter((id) => !existingIds.has(id));
    const removeFees = existingConnections.filter(
      (c) => !feeIds.includes(c.feeId)
    );

    if (newFees.length) {
      const validFacilities = await Facility.findAll({
        where: { id: newFees },
        attributes: ['id'],
      });

      const validIds = validFacilities.map((f) => f.id);
      if (validIds.length) {
        await RentalSettingsFees.bulkCreate(
          validIds.map((feeId) => ({ rentalSettingsId, feeId }))
        );
      }
    }

    if (removeFees.length) {
      await RentalSettingsFees.destroy({
        where: { id: removeFees.map((c) => c.id) },
      });
    }
  }
}
