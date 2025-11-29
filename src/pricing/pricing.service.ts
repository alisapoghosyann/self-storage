import {
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Op } from 'sequelize';
import { Pricing } from './entities/pricing.entity';
import { PricingGroup } from './entities/pricing_group.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { FacilityPricing } from './entities/facility_pricing.entity';
import { Sequelize } from 'sequelize-typescript';
import { UserCompanyService } from '@/user/user-company.service';
import { PermissionService } from '@/permission/permission.service';
import { IPricingQuery } from './interfaces/query.interface';
import {
  ICreatePricing,
  ICreatePricingElement,
  IEditPricingElement,
  IPricingUpdate,
} from './interfaces/payload.interface';
import { resErr } from './constants';
import { IRequestUser } from '@/auth/interfaces/request-user.type';

import { FacilityService } from '@/facility/facility.service';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { Response } from 'express';

@Injectable()
export class PricingService {
  constructor(
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    private readonly facilityService: FacilityService
  ) {}

  async getMaxPricing(): Promise<number | null> {
    try {
      const maxPrice = await Pricing.max('price');
      return typeof maxPrice === 'number' ? maxPrice / 100 : null;
    } catch (error) {
      console.error('Error fetching max pricing:', error);
      return null;
    }
  }

  async updateFacilities(pricingGroupId: number, facilityIds: number[]) {
    const existingConnections = await FacilityPricing.findAll({
      where: { pricingGroupId },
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
        await FacilityPricing.bulkCreate(
          validIds.map((facilityId) => ({ pricingGroupId, facilityId }))
        );
      }
    }

    if (removeFacilities.length) {
      await FacilityPricing.destroy({
        where: { id: removeFacilities.map((c) => c.id) },
      });
    }
  }

  async createPricingElement(
    { price, currency, pricingPeriod, pricingPlatform }: ICreatePricingElement,
    pricingGroupId: number
  ) {
    const pricing = await Pricing.create({
      price: Number((price * 100).toFixed(2)),
      currency,
      pricingPeriod,
      pricingPlatform,
      pricingGroupId,
    });

    return pricing;
  }

  async updatePricingElement(
    payload: IEditPricingElement,
    pricingGroupId: number
  ) {
    let pricing;
    if (payload.id) {
      pricing = await Pricing.findByPk(payload.id);

      if (!pricing) {
        throw new NotFoundException(resErr.notFound);
      }

      pricing.update({
        price: payload.price
          ? Number((payload.price * 100).toFixed(2))
          : pricing.price,
        currency: payload.currency || pricing.currency,
        pricingPeriod: payload.pricingPeriod || pricing.pricingPeriod,
        pricingPlatform: payload.pricingPlatform || pricing.pricingPlatform,
        pricingGroupId: pricingGroupId || pricing.pricingGroupId,
      });
    } else {
      pricing = await Pricing.create({
        price: Number(((payload.price as number) * 100).toFixed(2)),
        currency: payload.currency,
        pricingPeriod: payload.pricingPeriod,
        pricingPlatform: payload.pricingPlatform,
        pricingGroupId: pricingGroupId,
      });
    }

    return pricing;
  }

  async getPricing(
    companyId: number,
    { email, userId }: IRequestUser,
    { name, facilityIds, page, pageSize, period }: IPricingQuery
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
        'Pricing',
        companyId
      );

      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('Pricing View')
        )
        .map((facility: { id: number }) => facility.id);
    }
    const whereCondition: any = {};
    const periodCondition: any = {};

    if (name) {
      whereCondition[Op.or] = [{ name: { [Op.iLike]: `%${name}%` } }];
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

    if (period) {
      periodCondition[Op.or] = {
        pricingPeriod: { [Op.iLike]: `%${period}%` },
      };
    }

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const count = await PricingGroup.count({
      where: whereCondition,
      distinct: true,
      include: [
        {
          model: Pricing,
          required: true,
          where: periodCondition,
        },
        {
          model: FacilityPricing,
          required: true,
          include: [
            {
              model: Facility,
              required: true,
              where: facilityWhereCondition,
            },
          ],
        },
      ],
    });

    const rows = await PricingGroup.findAll({
      where: whereCondition,
      order: [['createdAt', 'DESC']],
      attributes: {
        exclude: ['updatedAt', 'deletedAt'],
        include: [
          [
            Sequelize.fn('ROUND', Sequelize.literal('base_price / 100.0'), 2),
            'basePrice',
          ],
        ],
      },
      include: [
        {
          model: Pricing,
          where: periodCondition,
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

        {
          model: FacilityPricing,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Facility,
              required: true,
              where: facilityWhereCondition,
              attributes: ['id', 'name'],
            },
          ],
        },
        {
          model: StorageUnit,
        },
      ],
      offset,
      limit: pageSize || 10,
    });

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

    const newData = await PricingGroup.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          required: true,
          model: FacilityPricing,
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
      const fullFacilities = newData.rows[index].facilityPricing;
      const filteredFullFacilities = !isAdmin
        ? fullFacilities.filter((fullFacility) =>
            keysWithView.find(
              (facilityId: number) => fullFacility.facility.id === facilityId
            )
          )
        : fullFacilities;

      return {
        ...row.toJSON(),
        filteredFullFacilities,
        inUse: !!row.storageUnits.length,
        hasMoreFacilities:
          !isAdmin && filteredFullFacilities.length !== fullFacilities.length,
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

  async getPricingById(pricingId: number) {
    const pricingGroup = await PricingGroup.findByPk(pricingId, {
      attributes: {
        exclude: ['createdAt', 'updatedAt', 'deletedAt'],
        include: [
          [
            Sequelize.fn('ROUND', Sequelize.literal('base_price / 100.0'), 2),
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
        {
          model: FacilityPricing,
          as: 'facilityPricing',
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

    if (!pricingGroup) {
      throw new NotFoundException(resErr.groupNotFound);
    }

    return pricingGroup;
  }

  async createPricing({
    facilityIds,
    name,
    basePrice,
    pricingItems,
  }: ICreatePricing) {
    const pricingGroup = await PricingGroup.create({
      name,
      basePrice: Math.floor(Number(basePrice * 100)),
    });

    await Promise.all(
      facilityIds.map((facility) =>
        FacilityPricing.create({
          facilityId: facility,
          pricingGroupId: pricingGroup.id,
        })
      )
    );

    pricingItems.forEach(
      async (type: ICreatePricingElement) =>
        await this.createPricingElement(type, pricingGroup.id)
    );

    return pricingGroup;
  }

  async updatePricing(
    id: number,
    payload: IPricingUpdate,
    userData: IRequestUser,
    companyId: number,
    res: Response
  ) {
    const pricing = await PricingGroup.findByPk(id, {
      include: [{ model: StorageUnit }],
    });

    if (!pricing) {
      throw new NotFoundException('Pricing group is not found');
    }

    if (pricing.storageUnits.length) {
      const filteredStorageUnits = pricing.storageUnits.map(
        (e) => e.dataValues
      );

      const connectedModels: { storageUnits?: any } = {
        storageUnits: filteredStorageUnits,
      };

      return res.status(409).json({
        message: 'Pricing is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    if (payload.name) {
      await PricingGroup.update({ name: payload.name }, { where: { id } });
    }

    if (payload.basePrice) {
      await PricingGroup.update(
        { basePrice: Math.floor(Number(payload.basePrice * 100)) },
        { where: { id } }
      );
    }

    if (payload.facilityIds && payload.facilityIds.length) {
      try {
        await this.updateFacilities(id, payload.facilityIds);
      } catch (error) {
        Logger.error(error, 'in update pricing');
      }
    }

    if (payload?.pricingItems?.length) {
      payload.pricingItems.forEach(
        async (type: IEditPricingElement) =>
          await this.updatePricingElement(type, id)
      );
    }

    return res.json({ message: 'Pricing successfully updated.' });
  }

  async deletePricing(id: number, res: Response) {
    const pricingGroup = await PricingGroup.findByPk(+id, {
      include: [{ model: StorageUnit }],
    });

    if (!pricingGroup) {
      throw new NotFoundException(resErr.groupNotFound);
    }

    if (pricingGroup.storageUnits.length) {
      const filteredStorageUnits = pricingGroup.storageUnits.map(
        (e) => e.dataValues
      );

      const connectedModels: { storageUnits?: any } = {
        storageUnits: filteredStorageUnits,
      };

      return res.status(409).json({
        message: 'Filter is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    const pricingGroupId = pricingGroup.id;
    await pricingGroup.destroy().catch((error) => {
      throw new ConflictException(
        resErr.failedToDelete('pricing', error.message)
      );
    });

    const pricingItems = await Pricing.findAll({ where: { pricingGroupId } });

    await Promise.all(
      pricingItems.map(async (pricingItem) => {
        await pricingItem.destroy();
      })
    );

    return res.json({ message: 'Pricing successfully deleted.' });
  }

  async getPricingFacilityIds(pricingId: number) {
    const pricingGroup = await PricingGroup.findByPk(pricingId, {
      include: [
        {
          model: FacilityPricing,
          as: 'facilityPricing',
          include: [
            {
              model: Facility,
              attributes: ['id'],
            },
          ],
        },
      ],
    });

    if (!pricingGroup) {
      throw new NotFoundException(resErr.groupNotFound);
    }

    const facilityIds = [
      ...new Set(pricingGroup.facilityPricing.map((fp) => fp.facility.id)),
    ];

    return facilityIds;
  }
}
