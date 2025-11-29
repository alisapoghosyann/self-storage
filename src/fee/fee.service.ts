import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Response } from 'express';
import { Fee } from './entities/fee.entity';
import { FeesFacilities } from './entities/fee.facilities.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { Op, Sequelize } from 'sequelize';
import { RentalSettingsFees } from './entities/rental_settings_fees.entity';
import { FacilityService } from '@/facility/facility.service';
import { GetAllWithNameDto } from '@/common/dtos/query.dto';
import { CreateFeeDto, EditFeeDto } from './fee.dto';

@Injectable()
export class FeeService {
  constructor(private readonly facilityService: FacilityService) {}

  async get(feeId: number) {
    const fee = await Fee.findByPk(feeId, {
      attributes: {
        exclude: ['createdAt', 'updatedAt', 'deletedAt'],
        include: [
          [
            Sequelize.literal(
              `TO_CHAR("amount"::numeric / 100, 'FM999999999.00')`
            ),
            'amount',
          ],
          'id',
          'createdAt',
          'name',
          'category',
          'description',
        ],
      },
      include: [
        {
          model: FeesFacilities,
          attributes: {
            exclude: [
              'createdAt',
              'updatedAt',
              'deletedAt',
              'feeId',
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

    if (!fee) {
      throw new NotFoundException('Fee not found');
    }

    return {
      ...fee.toJSON(),
      facilityList: fee.feesFacilities.map((item) => item.facility),
    };
  }

  async getAll({ name, page, pageSize, facilityIds }: GetAllWithNameDto) {
    const whereCondition: any = {};
    if (name) {
      whereCondition[Op.or] = [{ name: { [Op.iLike]: `%${name}%` } }];
    }

    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      facilityWhereCondition[Op.or] = [{ id: { [Op.in]: facilityIds } }];
    }

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const count = await Fee.count({
      where: whereCondition,
      distinct: true,
      include: [
        {
          model: RentalSettingsFees,
        },
        {
          model: FeesFacilities,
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

    const rows = await Fee.findAll({
      where: whereCondition,
      order: [['createdAt', 'DESC']],
      attributes: [
        'id',
        'createdAt',
        'name',
        'category',
        'description',
        [
          Sequelize.literal(
            `TO_CHAR("amount"::numeric / 100, 'FM999999999.00')`
          ),
          'amount',
        ],
      ],
      include: [
        {
          model: FeesFacilities,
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
    const newData = await Fee.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: [
        'id',
        'createdAt',
        'name',
        'category',
        [
          Sequelize.literal('TO_CHAR("amount" * 100, \'FM999999999.00\')'),
          'amount',
        ],
        'description',
      ],
      include: [
        {
          required: true,
          model: FeesFacilities,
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
      const fullFacilities = newData.rows[index].feesFacilities;

      return {
        ...row.toJSON(),
        inUse: !!row?.rentalSettingsFees?.length,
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
    name,
    category,
    facilityIds,
    amount,
    description,
  }: CreateFeeDto) {
    const newFee = await Fee.create({
      name,
      category,
      amount,
      description: description || null,
    });

    await Promise.all(
      facilityIds.map((facilityId) => {
        return FeesFacilities.create({
          facilityId,
          feeId: newFee.id,
        });
      })
    );

    return {
      message: 'Fee Created',
    };
  }

  async update(
    feeId: number,
    { name, facilityIds, category, amount, description }: EditFeeDto,
    res: Response
  ) {
    const fee = await Fee.findByPk(feeId, {
      include: [{ model: RentalSettingsFees }],
    });

    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }

    if (fee.rentalSettingsFees.length) {
      const connectedModels: { rentalSettingsFees?: any } = {};

      const filteredRentalSettings = fee.rentalSettingsFees.map(
        (d) => d.dataValues
      );

      if (filteredRentalSettings.length) {
        connectedModels.rentalSettingsFees = filteredRentalSettings;
      }

      return res.status(409).json({
        message: 'Fee is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    await fee.update({
      name: name || fee.name,
      category: category || fee.category,
      amount: amount || fee.amount,
      description: description || fee.description,
    });

    if (facilityIds && facilityIds.length) {
      await this.updateFacilities(feeId, facilityIds);
    }

    return res.json({ message: 'Fee successfully updated.' });
  }

  async delete(feeId: number, res: Response) {
    const fee = await Fee.findByPk(feeId, {
      include: { model: RentalSettingsFees },
    });

    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }

    if (fee.rentalSettingsFees.length) {
      const connectedModels: { rentalSettingsFees?: any } = {};

      const filteredRentalSettings = fee.rentalSettingsFees.map(
        (d) => d.dataValues
      );

      if (filteredRentalSettings.length) {
        connectedModels.rentalSettingsFees = filteredRentalSettings;
      }

      return res.status(409).json({
        message: 'Fee is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    await fee.destroy().catch((error) => {
      if (error) throw new ConflictException('Error during fee delete');
    });

    return res.status(200).json({
      message: 'Fee Deleted',
    });
  }

  async updateFacilities(feeId: number, facilityIds: number[]) {
    const existingConnections = await FeesFacilities.findAll({
      where: { feeId },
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
        await FeesFacilities.bulkCreate(
          validIds.map((facilityId) => ({ feeId, facilityId }))
        );
      }
    }

    if (removeFacilities.length) {
      await FeesFacilities.destroy({
        where: { id: removeFacilities.map((c) => c.id) },
      });
    }
  }
}
