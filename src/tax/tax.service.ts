import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ICreateTax, IEditTax } from './interfaces/tax.interface';
import { IGetAllFeesQuery } from './interfaces/query.interface';
import { Tax } from './entities/tax.entity';
import { TaxesFacilities } from './entities/tax.facilities.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { errMessages } from './constants';
import { Op, Sequelize } from 'sequelize';
import { FacilityService } from '@/facility/facility.service';

@Injectable()
export class TaxService {
  constructor(private readonly facilityService: FacilityService) {}

  async get(taxId: number) {
    const tax = await Tax.findByPk(taxId, {
      attributes: {
        exclude: ['createdAt', 'updatedAt', 'deletedAt'],
        include: [
          [
            Sequelize.literal(`
              CASE 
                WHEN "fee_rate" IS NULL THEN NULL 
                ELSE TO_CHAR("fee_rate"::numeric / 100, 'FM999999999.00') 
              END
            `),
            'feeRate',
          ],
          [
            Sequelize.literal(`
              CASE 
                WHEN "merchandise_rate" IS NULL THEN NULL 
                ELSE TO_CHAR("merchandise_rate"::numeric / 100, 'FM999999999.00') 
              END
            `),
            'merchandiseRate',
          ],
          [
            Sequelize.literal(`
              CASE 
                WHEN "rental_rate" IS NULL THEN NULL 
                ELSE TO_CHAR("rental_rate"::numeric / 100, 'FM999999999.00') 
              END
            `),
            'rentalRate',
          ],
          'id',
          'name',
          'description',
        ],
      },
      include: [
        {
          model: TaxesFacilities,
          attributes: {
            exclude: [
              'createdAt',
              'updatedAt',
              'deletedAt',
              'taxId',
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

    if (!tax) {
      throw new NotFoundException(errMessages.notFound);
    }

    return {
      ...tax.toJSON(),
      facilityList: tax.taxesFacilities.map((item) => item.facility),
    };
  }

  async getAll({ name, page, pageSize, facilityIds }: IGetAllFeesQuery) {
    const whereCondition: any = {};
    if (name) {
      whereCondition[Op.or] = [{ name: { [Op.iLike]: `%${name}%` } }];
    }

    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      facilityWhereCondition[Op.or] = [{ id: { [Op.in]: facilityIds } }];
    }

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const count = await Tax.count({
      where: whereCondition,
      distinct: true,
      include: [
        {
          model: TaxesFacilities,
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

    const rows = await Tax.findAll({
      where: whereCondition,
      order: [['createdAt', 'DESC']],
      attributes: {
        include: [
          [
            Sequelize.literal(`
              CASE 
                WHEN "fee_rate" IS NULL THEN NULL 
                ELSE TO_CHAR("fee_rate"::numeric / 100, 'FM999999999.00') 
              END
            `),
            'feeRate',
          ],
          [
            Sequelize.literal(`
              CASE 
                WHEN "merchandise_rate" IS NULL THEN NULL 
                ELSE TO_CHAR("merchandise_rate"::numeric / 100, 'FM999999999.00') 
              END
            `),
            'merchandiseRate',
          ],
          [
            Sequelize.literal(`
              CASE 
                WHEN "rental_rate" IS NULL THEN NULL 
                ELSE TO_CHAR("rental_rate"::numeric / 100, 'FM999999999.00') 
              END
            `),
            'rentalRate',
          ],
          'id',
          'name',
          'description',
        ],
      },
      include: [
        {
          model: TaxesFacilities,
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
    const newData = await Tax.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: {
        include: [
          [
            Sequelize.literal(`
              CASE 
                WHEN "fee_rate" IS NULL THEN NULL 
                ELSE TO_CHAR("fee_rate"::numeric / 100, 'FM999999999.00') 
              END
            `),
            'feeRate',
          ],
          [
            Sequelize.literal(`
              CASE 
                WHEN "merchandise_rate" IS NULL THEN NULL 
                ELSE TO_CHAR("merchandise_rate"::numeric / 100, 'FM999999999.00') 
              END
            `),
            'merchandiseRate',
          ],
          [
            Sequelize.literal(`
              CASE 
                WHEN "rental_rate" IS NULL THEN NULL 
                ELSE TO_CHAR("rental_rate"::numeric / 100, 'FM999999999.00') 
              END
            `),
            'rentalRate',
          ],
          'id',
          'name',
          'description',
        ],
      },
      include: [
        {
          required: true,
          model: TaxesFacilities,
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
      const fullFacilities = newData.rows[index].taxesFacilities;

      return {
        ...row.toJSON(),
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
    facilityIds,
    feeRate,
    rentalRate,
    merchandiseRate,
    description,
  }: ICreateTax) {
    const allFacilityTaxes = await Tax.findAll({
      include: [
        {
          model: TaxesFacilities,
          where: { facilityId: { [Op.in]: facilityIds } },
        },
      ],
    });

    if (allFacilityTaxes.length) {
      allFacilityTaxes.forEach((tax) => {
        if (
          (tax.feeRate && feeRate) ||
          (tax.merchandiseRate && merchandiseRate) ||
          (tax.rentalRate && rentalRate)
        ) {
          throw new BadRequestException(
            'You already have tax which include one of entered rates, please remove unneccesary rate or modify the other one'
          );
        }
      });
    }

    const newTax = await Tax.create({
      name,
      feeRate: feeRate ? feeRate * 100 : null,
      rentalRate: rentalRate ? rentalRate * 100 : null,
      merchandiseRate: merchandiseRate ? merchandiseRate * 100 : null,
      description: description || null,
    });

    await Promise.all(
      facilityIds.map((facilityId) => {
        return TaxesFacilities.create({
          facilityId,
          taxId: newTax.id,
        });
      })
    );

    return {
      message: 'Tax Created',
    };
  }

  async update(
    taxId: number,
    {
      name,
      facilityIds,
      feeRate,
      rentalRate,
      merchandiseRate,
      description,
    }: IEditTax
  ) {
    const tax = await Tax.findByPk(taxId);

    if (!tax) {
      throw new NotFoundException(errMessages.notFound);
    }

    const allFacilityTaxes = await Tax.findAll({
      include: [
        {
          model: TaxesFacilities,
          where: {
            facilityId: { [Op.in]: facilityIds },
            taxId: { [Op.ne]: taxId },
          },
        },
      ],
    });

    if (allFacilityTaxes.length) {
      allFacilityTaxes.forEach((tax) => {
        if (
          (tax.feeRate && feeRate) ||
          (tax.merchandiseRate && merchandiseRate) ||
          (tax.rentalRate && rentalRate)
        ) {
          throw new BadRequestException(
            'You already have tax which include one of entered rates, please remove unneccesary rate or modify the other one'
          );
        }
      });
    }

    await tax.update({
      name: name || tax.name,
      feeRate: feeRate ? feeRate * 100 : tax.feeRate,
      rentalRate: rentalRate ? rentalRate * 100 : tax.rentalRate,
      merchandiseRate: merchandiseRate
        ? merchandiseRate * 100
        : tax.merchandiseRate,
      description: description || tax.description,
    });

    if (facilityIds && facilityIds.length) {
      await this.updateFacilities(taxId, facilityIds);
    }

    return { message: 'Tax successfully updated.' };
  }

  async delete(taxId: number) {
    const tax = await Tax.findByPk(taxId);

    if (!tax) {
      throw new NotFoundException(errMessages.notFound);
    }

    await tax.destroy().catch((error) => {
      Logger.error('Error in Delete Tax', error);
      throw new ConflictException(errMessages.failedToDelete);
    });

    return {
      message: 'Tax Deleted',
    };
  }

  async updateFacilities(taxId: number, facilityIds: number[]) {
    const existingConnections = await TaxesFacilities.findAll({
      where: { taxId },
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
        await TaxesFacilities.bulkCreate(
          validIds.map((facilityId) => ({ taxId, facilityId }))
        );
      }
    }

    if (removeFacilities.length) {
      await TaxesFacilities.destroy({
        where: { id: removeFacilities.map((c) => c.id) },
      });
    }
  }

  async getUnavailableRates(facilityIds: number[]) {
    const taxes = await Tax.findAll({
      include: {
        model: TaxesFacilities,
        where: { facilityId: { [Op.in]: facilityIds } },
        include: [
          {
            model: Facility,
            attributes: ['name', 'id'],
          },
        ],
      },
    });

    if (!taxes.length) {
      return {
        data: [],
        message: 'All rates are available',
      };
    }

    const unavailableRates = taxes.map((tax) => {
      const taxData: Record<string, any> = {
        id: tax.id,
        name: tax.name,
      };

      if (tax.feeRate != null) {
        taxData.feeRate = tax.feeRate;
      }

      if (tax.merchandiseRate != null) {
        taxData.merchandiseRate = tax.merchandiseRate;
      }

      if (tax.rentalRate != null) {
        taxData.rentalRate = tax.rentalRate;
      }

      if (tax.taxesFacilities.length) {
        taxData.facilities = tax.taxesFacilities.map((taxFacility) => {
          return {
            name: taxFacility.facility.name,
            id: taxFacility.facility.id,
          };
        });
      }

      return taxData;
    });

    return {
      data: unavailableRates,
      message: 'Unavailable rates for selected facilities',
    };
  }
}
