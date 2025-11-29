import {
  ConflictException,
  forwardRef,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  NotImplementedException,
} from '@nestjs/common';
import { PermissionCategory } from './entities/permission_categories.entity';
import { Permission } from './entities/permissions.entity';
import { Op } from 'sequelize';
import { UserFacilityPermission } from './entities/user_facility_permissions.entity';
import { UserCompanyService } from '@/user/user-company.service';
import { UserService } from '@/user/user.service';
import { UserFacilities } from './entities/user_facilities.entity';
import { ConfigService } from '@nestjs/config';
import { PackageService } from '@/package/package.service';
import { UnitService } from '@/unit/unit.service';
import { UnitSizeService } from '@/unit/unit-size.service';
import { PricingService } from '@/pricing/pricing.service';
import { FilterService } from '@/filter/filter.service';
import { DimensionsService } from '@/unit/unit_dimension.service';
import { MerchandiseService } from '@/merchandise/merchandise.service';
import { InsuranceService } from '@/insurance/insurance.service';
import { DatabaseService } from '@/database/database.service';
import { TenantService } from '@/tenant/tenant.service';
import { RentalService } from '@/rental/rental.service';
import { GlobalCompaniesPortalUsers } from '@/user/entities/global_companies_portal_users.entity';
import { GetAllWithNameDto } from '@/common/dtos/query.dto';
import { StagesEnum } from '@/common';

@Injectable()
export class PermissionService {
  constructor(
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    private readonly userService: UserService,
    private readonly packageService: PackageService,
    private readonly unitService: UnitService,
    private readonly unitSizeService: UnitSizeService,
    private readonly pricingService: PricingService,
    private readonly filterService: FilterService,
    private readonly unitDimensionsService: DimensionsService,
    private readonly merchandiseService: MerchandiseService,
    private readonly insuranceService: InsuranceService,
    private readonly databaseService: DatabaseService,
    private readonly tenantService: TenantService,
    private readonly rentalService: RentalService
  ) {}

  async getPermissions({
    page = 1,
    pageSize = 10,
    name,
    facilityIds,
  }: GetAllWithNameDto): Promise<{
    data: Record<string, string[]>;
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const offset = (page - 1) * pageSize;

    const query = `
    WITH grouped_data AS (
        SELECT 
            pc.id AS category_id,
            pc.name AS category_name,
            COUNT(p.id) AS permission_count,
            JSON_AGG(
                JSON_BUILD_OBJECT(
                    'id', p.id,
                    'name', p.name
                )
            ) AS permissions
        FROM 
            permission_categories AS pc
        INNER JOIN 
            permissions AS p 
            ON pc.id = p.permission_category_id
        WHERE 
            pc.name ILIKE '%${name}%' 
            OR p.name ILIKE '%${name}%'
        GROUP BY 
            pc.id, pc.name
    ),
    total AS (
        SELECT COUNT(*) AS total_count 
        FROM grouped_data
    )
    SELECT 
        JSON_BUILD_OBJECT(
            'data', JSON_AGG(gd),
            'total_count', (SELECT total_count FROM total LIMIT 1),
            'page', ${page},
            'per_page', ${pageSize}
        ) AS result
    FROM 
        grouped_data AS gd
    LIMIT ${pageSize} OFFSET ${offset};
    `;

    let data = {};
    let total = 0;
    let totalPages = 0;

    if (PermissionCategory.sequelize) {
      const [rows]: any = await PermissionCategory.sequelize.query(query);

      const result = rows[0]?.result;
      const categories = result?.data || [];
      total = result?.total_count || 0;

      data = categories.reduce(
        (result: Record<string, string[]>, category: any) => {
          result[category.category_name] = category.permissions.map(
            (permission: any) => ({ name: permission.name, id: permission.id })
          );
          return result;
        },
        {}
      );
      totalPages = Math.ceil(total / pageSize);
    }

    return {
      data,
      total,
      currentPage: +page,
      totalPages,
    };
  }

  async getUserPermissions(userId: number) {
    const user = await this.userCompanyService.getPortalUser({ userId });

    const facilityData = await UserFacilities.findAll({
      where: { portalUserId: user.id },
      attributes: ['globalCompanyId', 'facilityName', 'facilityId'],
      include: [
        {
          model: UserFacilityPermission,
          include: [
            { model: Permission, include: [{ model: PermissionCategory }] },
          ],
        },
      ],
    });

    const result: any = {};

    facilityData.forEach(({ facilityName, userFacilityPermissions }) => {
      userFacilityPermissions.map(({ permission }) => {
        const categoryName = permission.permissionCategory.name;
        const permissionName = permission.name;

        if (!result[facilityName]) {
          result[facilityName] = {};
        }

        if (!result[facilityName][categoryName]) {
          result[facilityName][categoryName] = [];
        }

        result[facilityName][categoryName].push(permissionName);
      });
    });

    return result;
  }

  async getUserAvailableCategories(userId: number, facilityIds?: number[]) {
    const user = await this.userCompanyService.getPortalUser({ userId });

    const data = await UserFacilities.findAll({
      where: {
        portalUserId: user.id,
        facilityId: { [Op.in]: facilityIds },
      },
      attributes: ['globalCompanyId', 'facilityName', 'facilityId'],
      include: [
        {
          model: UserFacilityPermission,
          include: [
            {
              model: Permission,
              where: { name: { [Op.like]: '%View' } },
              include: [{ model: PermissionCategory }],
            },
          ],
        },
      ],
    });

    const categorySet = new Set<string>();

    data.forEach((item) => {
      if (item.userFacilityPermissions && item.userFacilityPermissions.length) {
        item.userFacilityPermissions.forEach(({ permission }) => {
          if (permission?.permissionCategory) {
            const categories = Array.isArray(permission.permissionCategory)
              ? permission.permissionCategory
              : [permission.permissionCategory];

            categories.forEach((category) => {
              if (category.name) {
                categorySet.add(category.name);
              }
            });
          }
        });
      }
    });

    return Array.from(categorySet);
  }

  async setUserPermissions(
    portalUserId: number,
    companyId: number,
    permissionData: {
      companyId: number;
      facilityName: string;
      facilityId: number;
      permissions: number[];
    }[]
  ) {
    const userFacilities = await UserFacilities.findAll({
      where: { portalUserId, globalCompanyId: companyId },
    });

    if (userFacilities.length) {
      const incomingFacilityIds = permissionData.map((item) => item.facilityId);

      const facilitiesToRemove = userFacilities.filter(
        (userFacility) => !incomingFacilityIds.includes(userFacility.facilityId)
      );

      await Promise.all(
        facilitiesToRemove.map(async (facilityToRemove) => {
          await UserFacilityPermission.destroy({
            where: { userFacilitiesId: facilityToRemove.id },
          });

          await facilityToRemove.destroy().catch((err) => {
            throw new HttpException('Error during facility changing', 409);
          });
        })
      );
    }

    await Promise.all(
      permissionData.map(
        async ({ companyId, facilityName, facilityId, permissions }) => {
          let userFacility = await UserFacilities.findOne({
            where: {
              portalUserId,
              globalCompanyId: companyId,
              facilityId,
              facilityName,
            },
            include: [
              {
                model: UserFacilityPermission,
                attributes: ['id', 'permissionId'],
              },
            ],
          });

          const isNew = !userFacility;
          if (!userFacility) {
            userFacility = await UserFacilities.create({
              portalUserId,
              globalCompanyId: companyId,
              facilityId,
              facilityName,
            });
          }
          let existingPermissionIds = new Set();
          if (userFacility.userFacilityPermissions) {
            existingPermissionIds = new Set(
              userFacility.userFacilityPermissions.map(
                (perm) => perm.permissionId
              )
            );
          }

          const newPermissions = permissions.filter(
            (permissionId) => !existingPermissionIds.has(permissionId)
          );

          const permissionsToRemove = isNew
            ? []
            : userFacility.userFacilityPermissions.filter(
                (perm) => !permissions.includes(perm.permissionId)
              );

          if (permissionsToRemove.length > 0) {
            await UserFacilityPermission.destroy({
              where: {
                id: permissionsToRemove.map((perm) => perm.id),
              },
            });
          }

          if (newPermissions.length > 0) {
            await UserFacilityPermission.bulkCreate(
              newPermissions.map((permissionId) => ({
                userFacilitiesId: userFacility.id,
                permissionId,
              }))
            );
          }

          return { message: 'Permissions successfully updated.' };
        }
      )
    );
  }

  async hasPermission(
    userId: number,
    permissionName: string,
    companyId: number | null,
    facilityIds: number[]
  ): Promise<boolean> {
    const currentCompanyId = companyId;
    const portalUser = await this.userCompanyService.getPortalUser({
      userId,
    });

    if (!portalUser) {
      throw new NotFoundException('Portal User not found');
    }

    const permission = await UserFacilities.findAll({
      where: {
        portalUserId: portalUser.id,
        globalCompanyId: currentCompanyId,
        facilityId: { [Op.in]: facilityIds },
      },

      include: [
        {
          model: UserFacilityPermission,
          required: true,
          include: [
            {
              model: Permission,
              required: true,
              where: { name: permissionName },
            },
          ],
        },
      ],
    });

    return permission.length === facilityIds.length;
  }

  async getUserFacilitiesByStage(
    email: string,
    stageName: string,
    companyId: number
  ): Promise<{ id: number; name: string; permissions: string[] }[]> {
    const portalUser = await this.userCompanyService.getPortalUser({
      email: email.toLowerCase(),
    });

    if (!portalUser) {
      throw new NotFoundException('Portal user not found');
    }

    const permissionData = await UserFacilities.findAll({
      where: { portalUserId: portalUser.id, globalCompanyId: companyId },
      attributes: ['facilityId', 'facilityName'],
      include: [
        {
          model: UserFacilityPermission,
          required: true,
          include: [
            {
              model: Permission,
              required: true,
              attributes: ['name'],
              include: [
                {
                  model: PermissionCategory,
                  required: true,
                  where: { name: { [Op.like]: `${stageName}` } },
                },
              ],
            },
          ],
        },
      ],
    });

    const mapData: Map<
      number,
      { id: number; name: string; permissions: string[] }
    > = new Map();

    permissionData.forEach(
      ({ facilityId, facilityName, userFacilityPermissions }) => {
        const permissions = userFacilityPermissions.map(
          ({ permission }) => permission.name
        );

        mapData.set(facilityId, {
          id: facilityId,
          name: facilityName,
          permissions,
        });
      }
    );

    return Array.from(mapData.values());
  }

  async getFacilityIdsByStage(
    stage: StagesEnum,
    requestedItemId: number,
    companyId: number
  ) {
    if (stage === StagesEnum.USER) {
      return this.userService.getUserFacilityIds(requestedItemId, companyId);
    }

    const wrapped = await this.databaseService.wrapSwitch(async () => {
      switch (stage) {
        case StagesEnum.UNIT:
          return this.unitService.getUnitFacilityIds(requestedItemId);
        case StagesEnum.PACKAGE:
          return this.packageService.getPackageFacilityIds(requestedItemId);
        case StagesEnum.UNIT_SIZE:
          return this.unitSizeService.getUnitSizeFacilityIds(requestedItemId);
        case StagesEnum.PRICING:
          return this.pricingService.getPricingFacilityIds(requestedItemId);
        case StagesEnum.FILTER:
          return this.filterService.getFilterFacilityIds(requestedItemId);
        case StagesEnum.UNIT_DIMENSIONS:
          return this.unitDimensionsService.getUnitDimensionsFacilityIds(
            requestedItemId
          );
        case StagesEnum.MERCHANDISE:
          return this.merchandiseService.getMerchandiseFacilityIds(
            requestedItemId
          );
        case StagesEnum.INSURANCE:
          return this.insuranceService.getInsuranceFacilityIds(requestedItemId);
        case StagesEnum.TENANT:
          return this.tenantService.getTenantFacilityIds(requestedItemId);
        case StagesEnum.RENTAL:
          return this.rentalService.getRentalFacilityId(requestedItemId);
        default:
          throw new NotImplementedException(
            'Not Implemented for entered stage'
          );
      }
    }, companyId);

    return wrapped();
  }

  async checkReservationPermissions(
    userId: number,
    companyId: number,
    facilityId: number
  ): Promise<boolean> {
    const requiredPermissions = [
      'Rental Edit',
      'Tenant Create',
      'Tenant Edit',
      'Tenant View',
      'Unit View',
      'Merchandise View',
    ];

    const portalUser = await GlobalCompaniesPortalUsers.findByPk(userId);
    if (!portalUser) throw new ConflictException('User not found');
    if (portalUser.isCompanyAdmin) return true;
    const missingPermissions: string[] = [];

    await Promise.all(
      requiredPermissions.map(async (permission) => {
        const hasPermission = await UserFacilityPermission.findOne({
          include: [
            {
              model: UserFacilities,
              where: {
                portalUserId: portalUser.portalUserId,
                facilityId,
                globalCompanyId: companyId,
              },
            },
            {
              model: Permission,
              where: {
                name: permission,
              },
            },
          ],
        });

        if (!hasPermission) {
          missingPermissions.push(permission);
        }
      })
    );

    if (missingPermissions.length === 0) {
      return true;
    } else {
      throw new ConflictException(
        `Missing required permissions: ${missingPermissions.join(', ')}`
      );
    }
  }
}
