import { getS3FileUrl } from '@/data-handler/helpers/s3-keygen.helper';
import {
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Op } from 'sequelize';
import { Facility } from '@/facility/entities/facilities.entity';
import { FacilityMerchandise } from './entities/facility_merchandises.entity';
import { PermissionService } from '@/permission/permission.service';
import { Merchandises } from './entities/merchandises.entity';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import { UserCompanyService } from '@/user/user-company.service';
import { FacilityService } from '@/facility/facility.service';
import { Response } from 'express';
import { RentalMerchandise } from '@/rental/entities/rental_merchandise.entity';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { GetAllWithNameDto } from '@/common/dtos/query.dto';
import {
  CreateMerchandiseDto,
  MerchandiseFacilityDataDto,
  UpdateMerchandiseDto,
} from './merchandise.dto';

@Injectable()
export class MerchandiseService {
  constructor(
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    private readonly dataHandlerService: DataHandlerService,
    private readonly facilityService: FacilityService
  ) {}

  async createMerchandise(
    { name, facilityData }: CreateMerchandiseDto,
    merchandiseImage: Express.Multer.File
  ) {
    const existingMerchandise = await Merchandises.findOne({
      where: { name },
    });

    if (existingMerchandise) {
      throw new ConflictException('Merchandise is already exist');
    }

    let merchandiseImageUrl = null;
    if (merchandiseImage) {
      merchandiseImageUrl = (
        await this.dataHandlerService.uploadData([merchandiseImage], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];
    }

    const merchandise = await Merchandises.create({
      name,
      merchandiseImageUrl,
    }).catch((error) => {
      throw new ConflictException(
        `Failed to create facility: ${error.message}`
      );
    });

    await Promise.all(
      facilityData.map(({ facilityId, price, inventory }) => {
        return FacilityMerchandise.create({
          facilityId,
          inventory,
          price: Math.floor(Number(price) * 100),
          merchandiseId: merchandise.id,
        });
      })
    );
  }

  async getMerchandiseById(merchandiseId: number) {
    const merchandise = await Merchandises.findByPk(merchandiseId, {
      include: [
        {
          model: FacilityMerchandise,
          required: true,
          include: [
            { model: Facility, attributes: ['id', 'name'], required: true },
          ],
        },
      ],
    });

    if (!merchandise) {
      throw new NotFoundException('Merchandise not found');
    }

    return {
      ...merchandise.toJSON(),
      merchandiseImageUrl: getS3FileUrl(merchandise.merchandiseImageUrl),
      facilityMerchandises: merchandise.facilityMerchandises.map(
        ({ price, inventory, facility }) => {
          return {
            inventory,
            price: price,

            facilityName: facility.dataValues.name,
            facilityId: facility.dataValues.id,
          };
        }
      ),
    };
  }

  async getMerchandises(
    companyId: number,
    { email, userId }: IRequestUser,
    { facilityIds = [], name, page, pageSize }: GetAllWithNameDto
  ) {
    let facilityList: any = [];
    let keysWithView: any = [];

    const isAdmin = await this.userCompanyService.isAdmin({
      email,
      companyUserId: userId,
    });

    if (isAdmin) {
      facilityList = await this.facilityService.getFacilitiesForAdmin();
    } else {
      facilityList = await this.permissionService.getUserFacilitiesByStage(
        email,
        'Merchandise',
        companyId
      );

      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('Merchandise View')
        )
        .map((facility: { id: number }) => facility.id);
    }

    const whereCondition: any = {};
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

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const count = await Merchandises.count({
      distinct: true,
      where: whereCondition,
      include: [
        {
          required: true,
          model: FacilityMerchandise,
          include: [
            {
              model: Facility,
              as: 'facility',
              required: true,
              where: facilityWhereCondition,
            },
          ],
        },
      ],
    });

    const rows = await Merchandises.findAll({
      order: [['createdAt', 'DESC']],
      where: whereCondition,
      attributes: ['id', 'name', 'merchandiseImageUrl', 'createdAt'],
      include: [
        {
          model: FacilityMerchandise,
          attributes: ['facilityId', 'price', 'inventory'],
          include: [
            {
              model: Facility,
              as: 'facility',
              required: !!(facilityIds && facilityIds.length),
              where: facilityWhereCondition,
              attributes: ['id', 'name'],
            },
          ],
        },
        { model: RentalMerchandise },
      ],
      offset,
      limit: pageSize || 10,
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

    const ids = rows.map((item) => item.id);

    const newData = await Merchandises.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: ['id', 'name', 'merchandiseImageUrl', 'createdAt'],
      include: [
        {
          model: FacilityMerchandise,
          required: true,
          include: [
            {
              model: Facility,
              required: true,
              as: 'facility',
              attributes: ['id', 'name'],
            },
          ],
        },
      ],
    });
    const data = rows.map((merchandise, index) => {
      const fullFacilities = newData.rows[index].facilityMerchandises;

      const filteredFacilityMerchandises = !isAdmin
        ? fullFacilities.filter((fullFacility) =>
            keysWithView.find(
              (facilityName: string) =>
                fullFacility.facility.name === facilityName
            )
          )
        : fullFacilities;

      const filteredFullFacilities = filteredFacilityMerchandises.map(
        ({ price, inventory, facility }) => {
          return {
            inventory,
            price: price,
            facilityName: facility.name,
            facilityId: facility.id,
          };
        }
      );
      return {
        ...merchandise.toJSON(),
        merchandiseImageUrl: getS3FileUrl(merchandise.merchandiseImageUrl),
        facilityMerchandises: merchandise.facilityMerchandises.map(
          ({ price, inventory, facility }) => {
            return {
              inventory,
              price: price,
              facilityName: facility.dataValues.name,
              facilityId: facility.dataValues.id,
            };
          }
        ),
        filteredFacilityMerchandises,
        filteredFullFacilities,
        inUse: !!merchandise.rentalMerchandise.length,
        hasMoreFacilities:
          !isAdmin &&
          !fullFacilities.every((facility) =>
            keysWithView.includes(facility.facilityId)
          ),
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

  async updateMerchandise(
    id: number,
    userData: IRequestUser,
    { name, facilityData }: UpdateMerchandiseDto = {},
    companyId: number,
    res: Response,
    merchandiseImage?: Express.Multer.File
  ) {
    const merchandise = await Merchandises.findByPk(id, {
      include: [{ model: RentalMerchandise }],
    });

    if (!merchandise) {
      throw new NotFoundException('Merchandise not found');
    }

    if (merchandise.rentalMerchandise.length) {
      const filteredRentalMerchandise = merchandise.rentalMerchandise.map(
        (e) => e.dataValues
      );

      const connectedModels: { rentalMerchandises?: any } = {
        rentalMerchandises: filteredRentalMerchandise,
      };

      return res.status(409).json({
        message: 'Merchandise is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    if (name) {
      await merchandise.update({
        name,
      });
    }

    if (merchandiseImage) {
      const landingImageUrl = await this.dataHandlerService.uploadData(
        [merchandiseImage],
        {
          addResized: true,
          addDate: true,
        }
      );

      if (merchandise.merchandiseImageUrl) {
        await this.dataHandlerService.deleteOptimizedAndOriginal(
          merchandise.merchandiseImageUrl
        );
      }

      merchandise.merchandiseImageUrl = landingImageUrl.originalFileNames[0];
      await merchandise.save().catch((error) => {
        throw new ConflictException(
          `Failed to update facility: ${error.message}`
        );
      });
    }

    if (facilityData && facilityData.length) {
      try {
        await this.updateFacilities(id, facilityData);
      } catch (error) {
        console.error('Error updating facility connections:', error);
      }
    }

    return res.json({ message: 'Merchandise updated' });
  }

  async updateFacilities(
    id: number,
    facilityData: MerchandiseFacilityDataDto[]
  ) {
    const existingConnections = await FacilityMerchandise.findAll({
      where: { merchandiseId: id },
      attributes: ['id', 'facilityId', 'price', 'inventory'],
      raw: true,
    });

    const existingMap = new Map(
      existingConnections.map((c) => [c.facilityId, c])
    );

    const newFacilities: MerchandiseFacilityDataDto[] = [];
    const updateFacilities: { id: number; price: number; inventory: number }[] =
      [];
    const removeFacilities: number[] = [];

    for (const { facilityId, price, inventory } of facilityData) {
      if (!existingMap.has(facilityId)) {
        newFacilities.push({ facilityId, price, inventory });
      } else {
        const existing = existingMap.get(facilityId)!;
        const formattedPrice = Math.floor(Number(price) * 100) || 0;

        if (
          existing.price !== formattedPrice ||
          existing.inventory !== inventory
        ) {
          updateFacilities.push({
            id: existing.id,
            price: formattedPrice,
            inventory,
          });
        }

        existingMap.delete(facilityId);
      }
    }

    removeFacilities.push(...existingMap.keys());

    if (newFacilities.length) {
      const validFacilities = await Facility.findAll({
        where: { id: newFacilities.map(({ facilityId }) => facilityId) },
        attributes: ['id'],
        raw: true,
      });

      const validIds = validFacilities.map((f) => f.id);
      if (validIds.length) {
        await FacilityMerchandise.bulkCreate(
          validIds.map((facilityId) => ({
            merchandiseId: id,
            facilityId,
            price:
              Math.floor(
                Number(
                  newFacilities.find((f) => f.facilityId === facilityId)?.price
                ) * 100
              ) || 0,
            inventory: newFacilities.find((f) => f.facilityId === facilityId)
              ?.inventory,
          }))
        );
      }
    }

    if (updateFacilities.length) {
      await Promise.all(
        updateFacilities.map(({ id, price, inventory }) =>
          FacilityMerchandise.update({ price, inventory }, { where: { id } })
        )
      );
    }

    if (removeFacilities.length) {
      await FacilityMerchandise.destroy({
        where: { facilityId: removeFacilities, merchandiseId: id },
      });
    }
  }

  async deleteMerchandise(id: number, res: Response): Promise<void | Response> {
    const merchandise = await Merchandises.findByPk(id, {
      include: [{ model: RentalMerchandise }],
    });

    if (!merchandise) {
      throw new NotFoundException('Merchandise not found');
    }

    if (merchandise.rentalMerchandise.length) {
      const filteredRentalMerchandise = merchandise.rentalMerchandise.map(
        (e) => e.dataValues
      );

      const connectedModels: { rentalMerchandises?: any } = {
        rentalMerchandises: filteredRentalMerchandise,
      };

      return res.status(409).json({
        message: 'Merchandise is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    await merchandise.destroy().catch((error) => {
      throw new ConflictException(
        `Failed to delete merchandise: ${error.message}`
      );
    });

    return res.json({ message: 'Merchandise successfully deleted.' });
  }

  async getMerchandiseFacilityIds(id: number) {
    const merchandise = await Merchandises.findByPk(id, {
      include: [
        {
          model: FacilityMerchandise,
          include: [{ model: Facility, attributes: ['id'] }],
        },
      ],
    });

    if (!merchandise) {
      throw new NotFoundException('Merchandise not found');
    }

    const facilityIds =
      merchandise.facilityMerchandises.map((item) => item.facility.id) || [];

    return [...new Set(facilityIds)];
  }
}
