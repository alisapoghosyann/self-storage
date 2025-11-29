import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Op, Sequelize } from 'sequelize';
import { Facility } from '@/facility/entities/facilities.entity';
import { InsuranceCompany } from './entities/insurance_companies.entity';
import { InsuranceCompanyTiers } from './entities/insurance_company_tiers.entity';
import { FacilityInsurance } from './entities/facility_insurance_companies.entity';
import { PermissionService } from '@/permission/permission.service';
import { UserCompanyService } from '@/user/user-company.service';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { FacilityService } from '@/facility/facility.service';
import { RentalInsurance } from './entities/rental_insurance.entity';
import { Response } from 'express';
import {
  CreateInsuranceDto,
  GetAllInsurancesQueryDto,
  UpdateInsuranceDto,
  UpdateTiersDto,
} from './insurance.dto';

@Injectable()
export class InsuranceService {
  constructor(
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    private readonly facilityService: FacilityService
  ) {}

  async createInsurance({ name, facilityIds, tiers }: CreateInsuranceDto) {
    const insuranceCompany = await InsuranceCompany.create({
      name,
      isCompanyDefault: false,
      isActive: true,
    });

    await Promise.all(
      tiers.map(({ coverageAmount, premiumAmount }) => {
        return InsuranceCompanyTiers.create({
          insuranceCompanyId: insuranceCompany.id,
          coverageAmount: Math.floor((coverageAmount || 0) * 100),
          premiumAmount: Math.floor((premiumAmount || 0) * 100),
          coveragePercentage: 100,
        });
      })
    );

    await Promise.all(
      facilityIds.map((facilityId) => {
        return FacilityInsurance.create({
          facilityId,
          insuranceCompanyId: insuranceCompany.id,
        });
      })
    );

    return insuranceCompany;
  }

  async getInsuranceById(insuranceId: number) {
    const insurance = await InsuranceCompany.findByPk(insuranceId, {
      attributes: ['id', 'name', 'isActive'],
      include: [
        {
          model: InsuranceCompanyTiers,
          attributes: [
            'id',
            'coveragePercentage',
            [
              Sequelize.literal(
                `TO_CHAR("insuranceCompanyTiers"."coverage_amount"::numeric / 100, 'FM999999999.00')`
              ),
              'coverageAmount',
            ],
            [
              Sequelize.literal(
                `TO_CHAR("insuranceCompanyTiers"."premium_amount"::numeric / 100, 'FM999999999.00')`
              ),
              'premiumAmount',
            ],
          ],
        },
        {
          model: FacilityInsurance,
          as: 'facilityInsuranceCompanies',
          include: [{ model: Facility, attributes: ['id', 'name'] }],
        },
      ],
    });

    if (!insurance) {
      throw new NotFoundException('Insurance not Found');
    }

    return insurance;
  }

  async getInsurances(
    companyId: number,
    { email, userId }: IRequestUser,
    { name, facilityIds, page, pageSize, isOnlyNames }: GetAllInsurancesQueryDto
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
        'Insurance',
        companyId
      );

      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('Insurance View')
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

    if (isOnlyNames) {
      const { rows } = await InsuranceCompany.findAndCountAll({
        attributes: ['id', 'name'],
      });

      return rows.map((item) => item.name);
    }

    const offset = ((page || 1) - 1) * (pageSize || 10);

    const count = await InsuranceCompany.count({
      where: whereCondition,
      distinct: true,
      include: [
        {
          model: FacilityInsurance,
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

    const rows = await InsuranceCompany.findAll({
      where: whereCondition,
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
      include: [
        {
          model: InsuranceCompanyTiers,
          as: 'insuranceCompanyTiers',
          attributes: [
            'id',
            'coveragePercentage',
            [
              Sequelize.literal(
                `TO_CHAR("insuranceCompanyTiers"."coverage_amount"::numeric / 100, 'FM999999999.00')`
              ),
              'coverageAmount',
            ],
            [
              Sequelize.literal(
                `TO_CHAR("insuranceCompanyTiers"."premium_amount"::numeric / 100, 'FM999999999.00')`
              ),
              'premiumAmount',
            ],
          ],
          include: [
            {
              model: RentalInsurance,
              attributes: { exclude: ['updatedAt', 'createdAt', 'deletedAt'] },
            },
          ],
        },
        {
          model: FacilityInsurance,
          attributes: ['insuranceCompanyId', 'id'],
          include: [
            {
              model: Facility,
              as: 'facility',
              where: facilityWhereCondition,
              required: true,
              attributes: ['id', 'name'],
            },
          ],
        },
      ],
      offset,
      limit: pageSize,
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

    const newData = await InsuranceCompany.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: ['id', 'name', 'isActive', 'createdAt'],
      include: [
        {
          model: FacilityInsurance,
          required: true,
          as: 'facilityInsuranceCompanies',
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
      const fullFacilities = newData.rows[index].facilityInsuranceCompanies;
      const filteredFullFacilities = !isAdmin
        ? fullFacilities.filter((fullFacility) =>
            keysWithView.find(
              (facilityId: number) => fullFacility.facility.id === facilityId
            )
          )
        : fullFacilities;

      return {
        ...row.toJSON(),
        inUse: row.insuranceCompanyTiers.some((e) => e.rentalInsurance.length),
        filteredFullFacilities,
        hasMoreFacilities:
          !isAdmin &&
          row.facilityInsuranceCompanies.length !== fullFacilities.length,
      };
    });

    return {
      data,
      newData,
      total: count,
      currentPage: page || 1,
      totalPages: Math.ceil(count / (pageSize || 10)),
      facilityList,
    };
  }

  async updateInsurance(
    id: number,
    { name, facilityIds, tiers, isCompanyDefault }: UpdateInsuranceDto,
    res: Response
  ) {
    const insurance = await InsuranceCompany.findByPk(id, {
      include: [
        { model: InsuranceCompanyTiers, include: [{ model: RentalInsurance }] },
      ],
    });

    if (!insurance) {
      throw new Error(`Insurance with ID ${id} not found.`);
    }

    if (
      insurance.insuranceCompanyTiers.length &&
      insurance.insuranceCompanyTiers.some((e) => e.rentalInsurance.length)
    ) {
      const filteredRentalInsurance = insurance.insuranceCompanyTiers
        .map((e) => ({
          id: e.id,
          rentalInsurances: e.rentalInsurance,
        }))
        .filter((e) => e.rentalInsurances.length);

      const connectedModels: { rentalInsurances?: any } = {};

      if (filteredRentalInsurance.length) {
        connectedModels.rentalInsurances = filteredRentalInsurance;
      }

      return res.status(409).json({
        message: 'Filter is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    if (name) {
      try {
        await insurance.update({
          name,
        });
      } catch (error) {
        console.error('Error updating insurance details:', error);
      }
    }

    if (isCompanyDefault) {
      try {
        await InsuranceCompany.update(
          { isCompanyDefault: false },
          { where: { isCompanyDefault: true } }
        );
      } catch (error) {
        console.error('Error updating insurance details:', error);
      }
    } else {
      const companyDefault = await InsuranceCompany.findOne({
        where: {
          isCompanyDefault: true,
        },
      });

      if (!companyDefault) {
        const facilities = await Facility.findAll({
          where: {
            externalInsurance: false,
            declineInsurance: false,
          },
          include: [
            {
              model: FacilityInsurance,
              as: 'facilityInsuranceCompanies',
            },
          ],
          having: Sequelize.literal(
            `COUNT("facilityInsuranceCompanies"."id") = 0`
          ),
          group: ['Facility.id', 'facilityInsuranceCompanies.id'],
        });

        await Promise.all(
          facilities.map(async (facility) => {
            await facility.update({
              externalInsurance: true,
              declineInsurance: true,
            });
          })
        );
      }
    }

    if (insurance) {
      await insurance.update({ isCompanyDefault });
    } else {
      console.error('Variable `insurance` is undefined or null.');
    }

    try {
      const facilitiesToUpdate = facilityIds?.length
        ? facilityIds
        : isCompanyDefault
          ? (await Facility.findAll()).map((f) => f.id)
          : [];

      if (facilitiesToUpdate.length) {
        await this.updateFacilities(id, facilitiesToUpdate);
      }
    } catch (error) {
      console.error('Error updating facility connections:', error);
    }

    if (tiers && tiers.length) {
      try {
        await this.updateTiers(id, tiers);
      } catch (error) {
        console.error('Error updating insurance tiers:', error);
      }
    }

    return res.json({ message: 'Insurance successfully updated.' });
  }

  async updateFacilities(id: number, facilityIds: number[]) {
    const existingConnections = await FacilityInsurance.findAll({
      where: { insuranceCompanyId: id },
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
        await FacilityInsurance.bulkCreate(
          validIds.map((facilityId) => ({
            insuranceCompanyId: id,
            facilityId,
          }))
        );
      }
    }

    if (removeFacilities.length) {
      await FacilityInsurance.destroy({
        where: { id: removeFacilities.map((c) => c.id) },
      });
    }
  }

  async updateTiers(insuranceCompanyId: number, tiers: UpdateTiersDto[]) {
    const existingTiers = await InsuranceCompanyTiers.findAll({
      where: { insuranceCompanyId: insuranceCompanyId },
      attributes: ['id', 'coverageAmount', 'premiumAmount'],
    });

    const existingTiersMap = new Map(existingTiers.map((t) => [t.id, t]));

    const newTiers = tiers.filter(({ id }) => !existingTiersMap.has(id));

    const removeTiers = existingTiers.filter(
      (t) => !tiers.find((ti) => ti.id === t.id)
    );

    const updateTiers = tiers.filter(
      ({ id, coverageAmount, premiumAmount }) => {
        const existing = existingTiersMap.get(id);
        return (
          existing &&
          (existing.coverageAmount !== coverageAmount ||
            existing.premiumAmount !== premiumAmount)
        );
      }
    );
    if (newTiers.length) {
      await InsuranceCompanyTiers.bulkCreate(
        newTiers.map(({ coverageAmount, premiumAmount }) => ({
          insuranceCompanyId,
          coverageAmount,
          premiumAmount,
          coveragePercentage: 100,
        }))
      );
    }

    if (removeTiers.length) {
      await InsuranceCompanyTiers.destroy({
        where: { id: removeTiers.map((t) => t.id) },
      });
    }

    if (updateTiers.length) {
      await Promise.all(
        updateTiers.map(({ id, coverageAmount, premiumAmount }) => {
          const existing = existingTiersMap.get(id);
          if (!existing) return null;
          return existing.update({
            coverageAmount,
            premiumAmount,
            coveragePercentage: 100,
          });
        })
      );
    }
  }

  async deleteInsurance(id: number, res: Response): Promise<Response> {
    const insurance = await InsuranceCompany.findByPk(id, {
      include: [{ model: FacilityInsurance }],
    });

    if (!insurance) {
      throw new NotFoundException(`Insurance with ID ${id} not found`);
    }

    if (
      insurance.insuranceCompanyTiers &&
      insurance.insuranceCompanyTiers.length &&
      insurance.insuranceCompanyTiers.some((e) => e.rentalInsurance.length)
    ) {
      const filteredRentalInsurance = insurance.insuranceCompanyTiers
        .map((e) => ({
          id: e.id,
          rentalInsurances: e.rentalInsurance,
        }))
        .filter((e) => e.rentalInsurances.length);

      const connectedModels: { rentalInsurances?: any } = {};

      if (filteredRentalInsurance && filteredRentalInsurance.length) {
        connectedModels.rentalInsurances = filteredRentalInsurance;
      }

      return res.status(409).json({
        message: 'Filter is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    const insuranceFacilitiesIds = insurance.facilityInsuranceCompanies.map(
      (facilityInsurance) => facilityInsurance.id
    );

    const filteredFacilities = await FacilityInsurance.findAll({
      where: {
        id: { [Op.in]: insuranceFacilitiesIds },
      },
      include: {
        model: Facility,
        required: true,
        where: {
          externalInsurance: false,
          declineInsurance: false,
        },
      },
      attributes: ['facilityId', 'insuranceCompanyId'],
      group: ['facilityId', 'insuranceCompanyId', 'facility.id'],
      having: Sequelize.and(
        Sequelize.where(
          Sequelize.fn(
            'COUNT',
            Sequelize.fn('DISTINCT', Sequelize.col('insurance_company_id'))
          ),
          1
        ),
        Sequelize.where(
          Sequelize.fn('MAX', Sequelize.col('insurance_company_id')),
          insurance.id
        )
      ),
    });

    if (filteredFacilities.length) {
      const facilityIds = filteredFacilities.map((f) => f.facilityId);

      await Facility.update(
        {
          externalInsurance: true,
          declineInsurance: true,
        },
        {
          where: {
            id: { [Op.in]: facilityIds },
          },
        }
      );
    }

    insurance.destroy();
    return res.json({ message: 'Insurance Deleted' });
  }

  async getInsuranceFacilityIds(id: number) {
    const insurance = await InsuranceCompany.findByPk(id, {
      include: [
        {
          model: FacilityInsurance,
          as: 'facilityInsuranceCompanies',
          include: [{ model: Facility, attributes: ['id'] }],
        },
      ],
    });

    if (!insurance) {
      throw new NotFoundException('Not Found');
    }

    const facilityIds =
      insurance.facilityInsuranceCompanies.map((item) => item.facility.id) ||
      [];

    return [...new Set(facilityIds)];
  }

  async changeFacilityInsuranceSettings(
    facilityId: number,
    updateData: { externalInsurance: boolean; declineInsurance: boolean }
  ) {
    const facility = await Facility.findByPk(facilityId);

    if (!facility) {
      throw new Error(`Facility with ID ${facilityId} not found`);
    }

    await facility.update(updateData);

    return {
      message: 'Insurance Settings changed',
    };
  }

  async getInsuranceSettings(facilityId: number) {
    const facility = await Facility.findByPk(facilityId, {
      attributes: ['id', 'externalInsurance', 'declineInsurance'],
    });

    if (!facility) {
      throw new Error(`Facility with ID ${facilityId} not found`);
    }

    const defaultInsurance = await InsuranceCompany.findOne({
      where: { isCompanyDefault: true },
    });

    const defaultInsuranceData = defaultInsurance?.id
      ? await this.getInsuranceById(defaultInsurance.id)
      : null;

    return {
      facility,
      defaultInsuranceData,
    };
  }
}
