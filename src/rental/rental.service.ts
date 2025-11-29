import { StoredVehicles } from './../tenant/entities/stored_vehicles.entity';
import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Rental, RentalStatusEnum } from './entities/rental.entity';
import { TenantBusinessNames } from '@/tenant/entities/tenant-business-names.entity';
import { StorageUnitPackage } from '@/package/entities/package.entity';
import { UnitPackageType } from '@/package/entities/package_type.entity';
import { UnitPackage } from '@/package/entities/unit_package.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { Op, WhereOptions } from 'sequelize';
import { UnitService } from '@/unit/unit.service';
import { UnitFilters } from '@/unit/entities/unit_filters.entity';
import { FilterOption } from '@/filter/entities/filter_options.entity';
import {
  IGetAllRentalsQuery,
  IMerchandise,
  IStoredVehicles,
} from './interfaces/rental.interface';
import { RentalMerchandise } from './entities/rental_merchandise.entity';
import { RentalInsurance } from '@/insurance/entities/rental_insurance.entity';
import { PersonalInformationService } from '@/personal-information/personal-information.service';
import { Tenant } from '@/tenant/entities/tenant.entity';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import { CompanyFile } from '@/data-handler/entities/company-file.entity';
import { Merchandises } from '@/merchandise/entities/merchandises.entity';
import { InsuranceCompanyTiers } from '@/insurance/entities/insurance_company_tiers.entity';
import { InsuranceCompany } from '@/insurance/entities/insurance_companies.entity';
import { TenantContacts } from '@/tenant/entities/tenant_contacts.entity';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { UserCompanyService } from '@/user/user-company.service';
import { FacilityService } from '@/facility/facility.service';
import { PermissionService } from '@/permission/permission.service';
import { Sequelize } from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { FacilityMerchandise } from '@/merchandise/entities/facility_merchandises.entity';
import { UnitDimension } from '@/unit/entities/unit_dimensions.entity';
import { PricingGroup } from '@/pricing/entities/pricing_group.entity';
import { Pricing } from '@/pricing/entities/pricing.entity';
import { ESignature } from '@/tenant/entities/e-signature/e-signature.entity';
import { CreateRentalMerchandiseDto } from './dtos/unit_merchandise.dto';
import { CreateRentalVehiclesDto } from './dtos/stored_vehicles.dto';
import {
  PersonalInfoModelTypeEnum,
  PersonalInfoTypeEnum,
} from '@/personal-information/interfaces/company-info.interface';
import { GetAllFilteredUnitsQuery, GetAllRentalsDto } from './dtos/query.dto';
import { CreateRentalDto } from './rental.dto';
import { TenantService } from '@/tenant/tenant.service';
import { WebsiteService } from '@/website/website.service';

@Injectable()
export class RentalService {
  constructor(
    private readonly unitService: UnitService,
    private readonly personalInformationService: PersonalInformationService,
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    private readonly facilityService: FacilityService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    private readonly dataHandlerService: DataHandlerService,
    @Inject(forwardRef(() => TenantService))
    private readonly tenantService: TenantService
  ) {}

  async create({ facilityId, tenantId }: CreateRentalDto) {
    const tenant = await this.tenantService.getById(tenantId);

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    await Rental.create({ tenantId, facilityId });
  }

  async getRentals({
    tenantId,
    facilityIds = [],
    page = 1,
    pageSize = 10,
    isDraft,
  }: GetAllRentalsDto) {
    const whereCondition: WhereOptions<Rental> = { tenantId };

    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      facilityWhereCondition[Op.or] = [{ id: { [Op.in]: facilityIds } }];
    }

    if (!isDraft) {
      whereCondition.status = { [Op.ne]: RentalStatusEnum.draft };
    }

    const offset = (page - 1) * pageSize;

    const count = await Rental.count({
      distinct: true,
      where: whereCondition,
      include: [
        {
          model: StorageUnit,
          required: true,
          include: [
            {
              model: PricingGroup,
              required: true,
              include: [
                {
                  model: Pricing,
                  required: true,
                  where: {
                    [Op.and]: [
                      Sequelize.where(
                        Sequelize.fn(
                          'LOWER',
                          Sequelize.col('pricing_platform')
                        ),
                        'web'
                      ),
                      Sequelize.where(
                        Sequelize.fn('LOWER', Sequelize.col('pricing_period')),
                        'monthly'
                      ),
                    ],
                  },
                },
              ],
            },
          ],
        },
        { model: StoredVehicles },
        {
          model: RentalInsurance,
          include: [
            {
              model: InsuranceCompanyTiers,
              include: [{ model: InsuranceCompany }],
            },
          ],
        },
        { model: TenantContacts },
      ],
    });

    const rows = await Rental.findAll({
      where: whereCondition,
      order: [['createdAt', 'DESC']],
      include: [
        { model: ESignature, required: false },
        {
          model: StorageUnit,
          required: true,
          include: [
            {
              model: PricingGroup,
              required: true,
              include: [
                {
                  model: Pricing,
                  required: true,
                  where: {
                    [Op.and]: [
                      Sequelize.where(
                        Sequelize.fn(
                          'LOWER',
                          Sequelize.col('pricing_platform')
                        ),
                        'web'
                      ),
                      Sequelize.where(
                        Sequelize.fn('LOWER', Sequelize.col('pricing_period')),
                        'monthly'
                      ),
                    ],
                  },
                },
              ],
            },
          ],
        },
        { model: StoredVehicles },
        {
          model: RentalInsurance,
          include: [
            {
              model: InsuranceCompanyTiers,
              include: [{ model: InsuranceCompany }],
            },
          ],
        },
        { model: TenantContacts },
      ],
      offset,
      limit: pageSize,
    });

    if (!rows.length) {
      return {
        data: [],
        total: count,
        currentPage: Number(page),
        totalPages: Math.ceil(count / pageSize),
      };
    }

    if (rows && rows.length) {
      const filtered = await Promise.all(
        rows.map(async (rental: any) => {
          if (rental.eSignature) {
            const signatureData =
              await this.dataHandlerService.getNameOfVerifiedDoc(rental.id);

            if (signatureData) {
              return {
                ...rental.toJSON(),
                verifiedDocName: signatureData,
              };
            }
          }

          return rental;
        })
      );

      return {
        data: filtered,
        total: count,
        currentPage: page,
        totalPages: Math.ceil(count / pageSize),
      };
    }
  }

  async changeRentalByTenant(
    tenantId: number,
    isBusiness: boolean,
    businessData: {
      name?: string;
      businessNameId?: number;
    },
    rentalId?: number,
    facilityId?: number
  ) {
    const { name, businessNameId } = businessData;

    if (!rentalId && !facilityId) {
      throw new BadRequestException('Facility is required for rental create');
    }

    const rental =
      (await Rental.findByPk(rentalId)) ||
      (await Rental.create({
        tenantId,
        facilityId,
        status: 'draft',
        isBusiness: isBusiness || false,
      }));

    if (!rental) {
      throw new ConflictException('error during rental creating');
    }

    let business;

    if (isBusiness && businessNameId) {
      business = await TenantBusinessNames.findByPk(businessNameId);

      if (business)
        await business.update({ businessName: name || business.businessName });
    } else if (isBusiness && name) {
      business = await TenantBusinessNames.findOne({
        where: { businessName: name, tenantId, rentalId: rental.id },
      });
      if (!business && name) {
        business = await TenantBusinessNames.create({
          businessName: name,
          tenantId,
          rentalId: rental.id,
        });
      }
    }

    if (business) {
      await rental?.update({ tenantBusinessNameId: business?.id });
    }

    if (rental) {
      if (!isBusiness && business) {
        await business.destroy();
      }

      await rental.update({
        tenantId,
        isBusiness: isBusiness || false,
        tenantBusinessNameId: business?.id || null,
      });
    }

    return {
      message: 'created',
      rentalId: rental.id,
    };
  }

  async getPackagesWithFilters(
    companyId: number,
    user: IRequestUser,
    {
      name,
      facilityIds,
      page,
      pageSize,
      maxPrice,
      minPrice,
      sizes,
      filters,
    }: GetAllFilteredUnitsQuery
  ) {
    const { data } = await this.unitService.getUnit(
      companyId,
      user,
      {
        facilityIds,
        page,
        pageSize,
        maxPrice,
        minPrice,
        sizes,
        filters,
      },
      true
    );
    const availableUnitIds = data.map((unit: StorageUnit) => unit.id);

    if (!data.length) {
      return [];
    }

    const { rows: packageList } = await StorageUnitPackage.findAndCountAll({
      distinct: true,
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          model: UnitPackageType,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
          required: true,
          include: [
            {
              model: UnitPackage,
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
              required: true,
              include: [
                {
                  model: StorageUnit,
                  required: true,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                    include: [
                      [
                        Sequelize.literal(
                          'TO_CHAR("price"::numeric / 100, \'FM999999999.00\')'
                        ),
                        'price',
                      ],
                    ],
                  },
                  where: {
                    id: { [Op.in]: availableUnitIds },
                  },
                },
              ],
            },
            {
              model: StorageUnit,
              as: 'exampleUnit',
              attributes: {
                exclude: ['createdAt', 'updatedAt', 'deletedAt'],
              },
              required: true,
              include: [
                {
                  model: UnitFilters,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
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
                  model: PricingGroup,
                  required: true,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
                  include: [
                    {
                      model: Pricing,
                      required: true,
                      where: {
                        [Op.and]: [
                          Sequelize.where(
                            Sequelize.fn(
                              'LOWER',
                              Sequelize.col('pricing_platform')
                            ),
                            'web'
                          ),
                          Sequelize.where(
                            Sequelize.fn(
                              'LOWER',
                              Sequelize.col('pricing_period')
                            ),
                            'monthly'
                          ),
                        ],
                      },
                      attributes: [
                        [
                          Sequelize.literal(
                            'TO_CHAR("price"::numeric / 100, \'FM999999999.00\')'
                          ),
                          'price',
                        ],
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    const result = await Promise.all(
      packageList
        .filter((packageItem: StorageUnitPackage) => {
          if (!name) return true;
          return (
            packageItem.name.toLowerCase().includes(name.toLowerCase()) ||
            packageItem.packageTypes.some((type) =>
              type.name.toLowerCase().includes(name.toLowerCase())
            ) ||
            packageItem.packageTypes.some((type) =>
              type.units.some(({ unit }) =>
                unit.name.toLowerCase().includes(name.toLowerCase())
              )
            )
          );
        })
        .map(async (item) => ({
          id: item.id,
          name: item.name,
          packageTypes: await Promise.all(
            item.packageTypes.map(async (packageType: any) => {
              const pricingGroup = packageType.exampleUnit.pricingGroup
                .pricing as any;
              return {
                id: packageType.id,
                name: packageType.name,
                price: pricingGroup[0].price,
                unitId: packageType.exampleUnit.id,
                isActive: !!packageType.units.length,
                units: await Promise.all(
                  packageType.units.map(
                    async ({ unit }: { unit: StorageUnit }) => ({
                      id: unit?.id,
                      name: unit?.name,
                      status: await this.getPackageUnitsWithRental(unit.id),
                    })
                  )
                ),
                filters: packageType.exampleUnit.filters.map(
                  (filter: any) => filter.option.name
                ),
              };
            })
          ),
        }))
    );

    return result;
  }

  async getPackageUnitsWithRental(storageUnitId: number) {
    const rentals = await Rental.findAll({
      where: { storageUnitId },
      attributes: ['status'],
    });

    return rentals.map((rental) => rental.status);
  }

  async changeRentalMerchantStep({
    rentalId,
    unitId,
    packageTypeId,
    moveInDate,
    merchandises,
  }: CreateRentalMerchandiseDto) {
    const rental = await Rental.findOne({ where: { id: rentalId } });

    if (!rental) {
      throw new ConflictException('error during rental changing');
    }

    if (unitId && unitId !== rental.storageUnitId) {
      await rental.update({ storageUnitId: unitId });
    }

    if (moveInDate && moveInDate !== rental.scheduledMoveInDate) {
      await rental.update({ scheduledMoveInDate: moveInDate });
    }

    if (merchandises && merchandises.length) {
      this.updateMerchandises(rentalId, merchandises);
    }

    if (packageTypeId !== rental.packageTypeId) {
      await rental.update({ packageTypeId: packageTypeId });
    }
  }

  async updateMerchandises(rentalId: number, merchandises: IMerchandise[]) {
    const merchandiseList = await RentalMerchandise.findAll({
      where: { rentalId },
      attributes: ['id', 'merchandiseId'],
    });

    const existingMerchandiseIds = merchandiseList.map(
      (item) => item.merchandiseId
    );

    const toDelete = merchandiseList.filter(
      (item) =>
        !merchandises.some(
          (newItem) => newItem.merchandiseId === item.merchandiseId
        )
    );

    const toAdd = merchandises.filter(
      (newItem) => !existingMerchandiseIds.includes(newItem.merchandiseId)
    );

    const toUpdate = merchandises.filter((newItem) =>
      existingMerchandiseIds.includes(newItem.merchandiseId)
    );

    if (toDelete.length) {
      await RentalMerchandise.destroy({
        where: {
          id: toDelete.map((item) => item.id),
        },
      });
    }

    if (toAdd.length) {
      await RentalMerchandise.bulkCreate(
        toAdd.map((item) => ({
          rentalId,
          merchandiseId: item.merchandiseId,
          count: item.count,
        }))
      );
    }

    if (toUpdate.length) {
      for (const item of toUpdate) {
        const [record, created] = await RentalMerchandise.findOrCreate({
          where: { rentalId, merchandiseId: item.merchandiseId },
          defaults: { count: item.count },
        });

        if (!created) {
          await record.update({ count: item.count });
        }
      }
    }
  }

  async updateStoredVehicles(
    rentalId: number,
    storedVehicles: IStoredVehicles[]
  ) {
    const vehiclesList = await StoredVehicles.findAll({
      where: { rentalId },
      attributes: ['id'],
    });

    const existingVehiclesIds = vehiclesList.map((item) => item.id);

    const toDelete = vehiclesList.filter(
      (item) => !storedVehicles.some((newItem) => newItem.id === item.id)
    );

    const toAdd = storedVehicles.filter(
      (newItem) => !existingVehiclesIds.includes(newItem.id)
    );

    const toUpdate = storedVehicles.filter((newItem) =>
      existingVehiclesIds.includes(newItem.id)
    );

    if (toDelete.length) {
      await StoredVehicles.destroy({
        where: {
          id: toDelete.map((item) => item.id),
        },
      });
    }

    if (toAdd.length) {
      await StoredVehicles.bulkCreate(
        toAdd.map((item) => ({
          rentalId,
          make: item.make,
          model: item.model,
          vin: item.vin,
          licensePlateNumber: item.licensePlateNumber,
          licenseState: item.licenseState,
          description: item.description,
        }))
      );
    }

    for (const item of toUpdate) {
      await StoredVehicles.update(
        {
          make: item.make,
          model: item.model,
          vin: item.vin,
          licensePlateNumber: item.licensePlateNumber,
          licenseState: item.licenseState,
          description: item.description,
        },
        {
          where: {
            id: item.id,
          },
        }
      );
    }
  }

  async changeLienHoldersAndVehicles({
    rentalId,
    lienHolders,
    storedVehicles,
  }: CreateRentalVehiclesDto) {
    const rental = await Rental.findOne({ where: { id: rentalId } });
    if (!rental) {
      throw new ConflictException('error during rental changing');
    }
    if (lienHolders && lienHolders.length) {
      rental.update('lienHolders', lienHolders);
    }
    if (storedVehicles && storedVehicles.length) {
      this.updateStoredVehicles(rentalId, storedVehicles);
    }
  }

  async updateRentalInsurance({
    rentalId,
    insuranceTierId,
    insuranceTierType,
  }: {
    rentalId: number;
    insuranceTierId?: number;
    insuranceTierType: string;
  }): Promise<void> {
    const rental = await Rental.findOne({ where: { id: rentalId } });
    if (!rental) {
      throw new ConflictException(`Rental with ID ${rentalId} not found`);
    }

    let insuranceTier: any;
    if (insuranceTierType === 'company') {
      insuranceTier = await InsuranceCompanyTiers.findOne({
        where: { id: insuranceTierId },
      });

      if (!insuranceTier) {
        throw new ConflictException(
          `Insurance tier with ID ${insuranceTierId} not found`
        );
      }
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);

    const existingInsurance = await RentalInsurance.findOne({
      where: { rentalId },
    });

    if (existingInsurance) {
      if (insuranceTier) {
        await existingInsurance.update({
          insuranceCompanyTierId: insuranceTier.id,
          coverageAmount: insuranceTier.coverageAmount,
          premiumAmount: insuranceTier.premiumAmount,
          startDate,
          endDate,
        });
      } else {
        await existingInsurance.destroy();
      }
    } else {
      if (insuranceTier) {
        await RentalInsurance.create({
          rentalId,
          insuranceCompanyTierId: insuranceTier.id,
          coverageAmount: insuranceTier.coverageAmount,
          premiumAmount: insuranceTier.premiumAmount,
          startDate,
          endDate,
        });
      }
    }

    rental.insuranceType = insuranceTierType;
    await rental.save();
  }

  async getRentalFullData(rentalId: number) {
    const rental = await Rental.findByPk(rentalId, {
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        { model: ESignature, required: false },
        {
          model: Facility,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
        },
        {
          model: Tenant,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt', 'password'],
          },
          include: [
            {
              model: TenantBusinessNames,
              required: false,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
            },
          ],
        },
        {
          model: TenantBusinessNames,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: StorageUnit,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: StoredVehicles,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: TenantContacts,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: RentalMerchandise,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Merchandises,
              required: false,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
            },
          ],
        },
        {
          model: RentalInsurance,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: InsuranceCompanyTiers,
              required: false,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
              include: [
                {
                  model: InsuranceCompany,
                  required: false,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
                },
              ],
            },
          ],
        },
      ],
      subQuery: false,
    });

    if (!rental) {
      throw new NotFoundException('Rental not found');
    }

    const [addresses, phoneNumbers, documents] = await Promise.all([
      this.personalInformationService.getPersonalInformationByModel(
        PersonalInfoModelTypeEnum.tenant,
        rental.tenantId,
        PersonalInfoTypeEnum.address
      ),
      this.personalInformationService.getPersonalInformationByModel(
        PersonalInfoModelTypeEnum.tenant,
        rental.tenantId,
        PersonalInfoTypeEnum.phone
      ),
      CompanyFile.findAll({
        where: { modelId: rental.tenantId, modelName: 'tenant' },
      }),
    ]);

    const contactsData = await Promise.all(
      Array.isArray(rental.tenantContacts)
        ? rental.tenantContacts.map(async (contact) => {
            const [contactAddresses, contactPhones] = await Promise.all([
              this.personalInformationService.getPersonalInformationByModel(
                PersonalInfoModelTypeEnum.tenant_contacts,
                contact.id,
                PersonalInfoTypeEnum.address
              ),
              this.personalInformationService.getPersonalInformationByModel(
                PersonalInfoModelTypeEnum.tenant_contacts,
                contact.id,
                PersonalInfoTypeEnum.phone
              ),
            ]);

            return {
              ...contact.toJSON(),
              addresses: contactAddresses,
              phoneNumbers: contactPhones,
            };
          })
        : []
    );

    return {
      ...rental.toJSON(),
      tenant: {
        ...rental.tenant.toJSON(),
        addresses,
        phoneNumbers,
        documents,
      },
      contacts: contactsData,
    };
  }

  async getFilteredRentalDataForEmail(rentalId: number) {
    const rental = await Rental.findByPk(rentalId, {
      attributes: [
        'facility',
        'packageType',
        'scheduledMoveInDate',
        'storageUnit',
      ],
      include: [
        { model: Facility, required: true },
        {
          model: StorageUnit,
          required: true,
          include: [{ model: UnitDimension, required: true }],
        },
        {
          model: UnitPackageType,
          required: true,
          include: [
            {
              model: StorageUnitPackage,
              required: true,
            },
            {
              model: StorageUnit,
              required: true,
              include: [
                {
                  model: PricingGroup,
                  required: true,
                  include: [
                    {
                      model: Pricing,
                      required: true,
                      where: {
                        [Op.and]: [
                          Sequelize.where(
                            Sequelize.fn(
                              'LOWER',
                              Sequelize.col('pricing_platform')
                            ),
                            'web'
                          ),
                          Sequelize.where(
                            Sequelize.fn(
                              'LOWER',
                              Sequelize.col('pricing_period')
                            ),
                            'monthly'
                          ),
                        ],
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });

    if (!rental) {
      throw new NotFoundException('Rental Not Found');
    }

    return rental;
  }

  async getRentalsFullData(
    companyId: number,
    { email, userId }: IRequestUser,
    { facilityIds, page, pageSize }: IGetAllRentalsQuery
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
        'Rental',
        companyId
      );

      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('Rental View')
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

    const offset = ((page || 1) - 1) * (pageSize || 10);
    const { count, rows } = await Rental.findAndCountAll({
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
      include: [
        {
          model: Tenant,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: TenantBusinessNames,
              required: false,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
            },
          ],
        },
        {
          model: TenantBusinessNames,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: StorageUnit,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: StoredVehicles,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: TenantContacts,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: RentalMerchandise,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Merchandises,
              required: false,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
            },
          ],
        },
        {
          model: RentalInsurance,
          required: false,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: InsuranceCompanyTiers,
              required: false,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
              include: [
                {
                  model: InsuranceCompany,
                  required: false,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
                },
              ],
            },
          ],
        },
        {
          model: Facility,
          where: facilityWhereCondition,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
        },
      ],
      offset,
      distinct: true,
      subQuery: false,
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

    const data = await Promise.all(
      rows.map(async (rental) => {
        const [addresses, phoneNumbers, documents] = await Promise.all([
          this.personalInformationService.getPersonalInformationByModel(
            PersonalInfoModelTypeEnum.tenant,
            rental.tenantId,
            PersonalInfoTypeEnum.address
          ),
          this.personalInformationService.getPersonalInformationByModel(
            PersonalInfoModelTypeEnum.tenant,
            rental.tenantId,
            PersonalInfoTypeEnum.phone
          ),
          CompanyFile.findAll({
            where: { modelId: rental.tenantId, modelName: 'tenant' },
          }),
        ]);

        const contactsData = await Promise.all(
          Array.isArray(rental.tenantContacts)
            ? rental.tenantContacts.map(async (contact) => {
                const [contactAddresses, contactPhones] = await Promise.all([
                  this.personalInformationService.getPersonalInformationByModel(
                    PersonalInfoModelTypeEnum.tenant_contacts,
                    contact.id,
                    PersonalInfoTypeEnum.address
                  ),
                  this.personalInformationService.getPersonalInformationByModel(
                    PersonalInfoModelTypeEnum.tenant_contacts,
                    contact.id,
                    PersonalInfoTypeEnum.phone
                  ),
                ]);

                return {
                  ...contact.toJSON(),
                  addresses: contactAddresses,
                  phoneNumbers: contactPhones,
                };
              })
            : []
        );

        return {
          ...rental.toJSON(),
          tenant: {
            ...rental.tenant.toJSON(),
            addresses,
            phoneNumbers,
            documents,
          },
          contacts: contactsData,
        };
      })
    );

    return {
      data,
      total: count,
      currentPage: page || 1,
      totalPages: Math.ceil(count / (pageSize || 10)),
      facilityList,
    };
  }

  async deleteRental(id: number, res: Response) {
    const reservation = await Rental.findByPk(id);

    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }

    await reservation.destroy().catch((error) => {
      Logger.error('Error in Delete Unit', error);
      throw new ConflictException('Reservation delete failed');
    });

    return res.json();
  }

  async getRentalFacilityId(rentalId: number) {
    const rental: any = await Rental.findByPk(rentalId, {
      include: [
        {
          model: Facility,
          attributes: ['id'],
        },
      ],
    });

    if (!rental) {
      throw new NotFoundException('Rental Not Found');
    }

    return [rental.facility.id];
  }

  async checkAvailability(rentalId: number) {
    const rental = await Rental.findOne({
      where: { id: rentalId },
      attributes: ['id', 'storageUnitId', 'facilityId'],
      include: [
        { model: RentalMerchandise, attributes: ['merchandiseId', 'count'] },
      ],
    });
    if (!rental) throw new NotFoundException('Rental Not Found');

    if (rental.rentalMerchandise && rental.rentalMerchandise.length) {
      const merchandises = await FacilityMerchandise.findAll({
        where: {
          merchandiseId: {
            [Op.in]: rental.rentalMerchandise.map((item) => item.merchandiseId),
          },
          facilityId: rental.facilityId,
        },
        attributes: ['id', 'merchandiseId', 'facilityId', 'inventory'],
      });

      if (merchandises && merchandises.length) {
        const isAvailable = merchandises.every((merchandise) => {
          const rentalMerchandise = rental.rentalMerchandise.find(
            (item) => item.merchandiseId === merchandise.merchandiseId
          );

          if (rentalMerchandise) {
            return merchandise.inventory >= rentalMerchandise?.count;
          }
          return false;
        });

        if (!isAvailable) {
          throw new ConflictException('Merchandises not available');
        }
      }

      if (rental.storageUnitId) {
        const storageUnit = await StorageUnit.findOne({
          where: { id: rental.storageUnitId },
          include: [
            {
              model: Rental,
              where: { status: 'completed' },
              attributes: [
                'id',
                'scheduledMoveInDate',
                'scheduledMoveOutDate',
                'status',
                'storageUnitId',
              ],
            },
          ],
        });

        if (storageUnit) {
          throw new ConflictException('Storage Unit already reserved');
        }
      }
    }
    return { message: 'Success' };
  }
}
