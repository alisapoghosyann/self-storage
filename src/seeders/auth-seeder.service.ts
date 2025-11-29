import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PortalUser } from '@/user/entities/portal_users.entity';
import { Permission } from '@/permission/entities/permissions.entity';
import { PermissionCategory } from '@/permission/entities/permission_categories.entity';
import { FilterOption } from '@/filter/entities/filter_options.entity';
import { Filter } from '@/filter/entities/filter.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { FacilityFilters } from '@/filter/entities/facility_filters.entity';
import { CompanyService } from '@/company/company.service';
import { GlobalCompaniesPortalUsers } from '@/user/entities/global_companies_portal_users.entity';
import { UserFacilityPermission } from '@/permission/entities/user_facility_permissions.entity';
import { PhoneNumbers } from '@/personal-information/entities/phone.entity';
import { UserFacilities } from '@/permission/entities/user_facilities.entity';

@Injectable()
export class SeederService {
  constructor(
    private readonly configService: ConfigService,
    private readonly companyService: CompanyService
  ) {}

  async seed() {
    // await this.seedAdminUser();
    // await this.seedPermissions();
  }

  private async seedAdminUser() {
    const email = this.configService.get<string>('ADMIN.email');
    if (!email) {
      throw new Error('ADMIN email is not configured');
    }

    const adminUser = await PortalUser.findOne({ where: { email } });

    if (!adminUser) {
      const password = this.configService.get<string>('ADMIN.password') || '';
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      await PortalUser.create({
        email,
        password: hashedPassword,
        requirePasswordReset: false,
        refreshToken: '',
      });
    }
  }

  public async seedCompanyUsers(index: number) {
    try {
      console.log(`Starting seedCompanyUsers for index ${index}`);

      const facilities = await Facility.findAll({ attributes: ['id', 'name'] });
      const permissions = await Permission.findAll({ attributes: ['id'] });

      const users = [
        {
          email: 'alisapoghosyan100@gmail.com',
          password:
            '$2b$10$bH9sjb5iGdiT7nS4cQpxXOE2wJy5TrZKGGZ7vchaUR5h4Fb3pu7QW',
          firstName: 'Alisa',
          lastName: 'Poghosyan',
          isCompanyAdmin: true,
        },
        {
          email: 'arevik.mosinyan100@gmail.com',
          password:
            '$2b$10$BLOiYm9bicDMNumADSuMpePOEjUppzmgvOFZeHhAqCUJn5I6nagL2',
          firstName: 'Arevik',
          lastName: 'Mosinyan',
          isCompanyAdmin: false,
        },
        {
          email: 'elen.aynajyan100@gmail.com',
          password:
            '$2b$10$thVzglN6RLj4GE7BDIuUeeHq1uSUKDRFE9oQ3KWzbnuQQI2IE/./i',
          firstName: 'Elen',
          lastName: 'Aynajyan',
          isCompanyAdmin: false,
        },
        {
          email: 'elmira.grigoryan100@gmail.com',
          password:
            '$2b$10$3iM5MYIVdrZ77QefQLN/1eHbw85HOm6xjxDoaJeH9sizSyOzQfHjO',
          firstName: 'Elmira',
          lastName: 'Grigoryan',
          isCompanyAdmin: false,
        },
        {
          email: 'shmilibreuer@gmail.com',
          password:
            '$2b$10$i.uP5sHIVn1UuHRIcPRoBuBCvw/BKnlLNLM6bzyGLCZlnNlw1kUZW',
          firstName: 'Shmili',
          lastName: 'Breuer',
          isCompanyAdmin: false,
        },
      ];

      const targetUser = users[index - 1];
      if (!targetUser) {
        console.warn('Invalid index provided. Exiting...');
        return;
      }

      const { email, password, firstName, lastName, isCompanyAdmin } =
        targetUser;

      console.log(`Processing user: ${email}`);

      // Find or create the user
      let user = await PortalUser.findOne({ where: { email } });
      if (!user) {
        user = await PortalUser.create({ email, password });
      }

      // const company = await this.companyService.getCompanyById(1, true);
      // const globalCompanyId =
      //   typeof company === 'number' ? company : company.id;

      // console.log(`Assigning user to company ${globalCompanyId}`);

      // Create GlobalCompanyPortalUser entry if it doesn't exist
      const [globalCompanyUser] = await GlobalCompaniesPortalUsers.findOrCreate(
        {
          where: { portalUserId: user.id },
          defaults: {
            portalUserId: user.id,
            globalCompanyId: 1,
            firstName,
            lastName,
            isCompanyAdmin,
            defaultCompany: true,
            status: 'active',
            jobTitle: 'Developer',
          } as GlobalCompaniesPortalUsers,
        }
      );

      // Create phone number
      await PhoneNumbers.create({
        globalCompaniesPortalUsersId: globalCompanyUser.id,
        phoneCountryCode: 1,
        phoneNumber: Math.floor(1000000000 + Math.random() * 9000000000), // Generate a valid 10-digit number
        extension: 10,
        SMSCapable: true,
      });

      // Assign facilities one by one to prevent timeouts
      for (const { name: facilityName, id: facilityId } of facilities) {
        const [userFacility] = await UserFacilities.findOrCreate({
          where: {
            portalUserId: user.id,
            globalCompanyId: 1,
            facilityId,
            facilityName,
          },
          defaults: {
            portalUserId: user.id,
            globalCompanyId: 1,
            facilityId,
            facilityName,
          },
        });

        // Assign permissions sequentially to prevent timeout
        for (const permission of permissions) {
          await UserFacilityPermission.findOrCreate({
            where: {
              userFacilitiesId: userFacility.id,
              permissionId: permission.id,
            },
            defaults: {
              userFacilitiesId: userFacility.id,
              permissionId: permission.id,
            },
          });
        }
      }

      console.log(`User ${email} seeded successfully.`);
    } catch (error) {
      console.error('Error in seedCompanyUsers:', error);
    }
  }

  public async seedPermissions() {
    const permissionData = [
      {
        categoryName: 'User',
        permissions: ['User Create', 'User Edit', 'User Delete', 'User View'],
      },
      {
        categoryName: 'Unit',
        permissions: ['Unit View', 'Unit Edit', 'Unit Create', 'Unit Delete'],
      },
      {
        categoryName: 'Tenant',
        permissions: [
          'Tenant View',
          'Tenant Edit',
          'Tenant Create',
          'Tenant Delete',
        ],
      },
      {
        categoryName: 'Package',
        permissions: [
          'Package View',
          'Package Edit',
          'Package Create',
          'Package Delete',
        ],
      },
      {
        categoryName: 'Pricing',
        permissions: [
          'Pricing View',
          'Pricing Edit',
          'Pricing Create',
          'Pricing Delete',
        ],
      },
      {
        categoryName: 'Unit Size',
        permissions: [
          'Unit Size View',
          'Unit Size Edit',
          'Unit Size Create',
          'Unit Size Delete',
        ],
      },
      {
        categoryName: 'Unit Dimensions',
        permissions: [
          'Unit Dimensions View',
          'Unit Dimensions Edit',
          'Unit Dimensions Create',
          'Unit Dimensions Delete',
        ],
      },

      {
        categoryName: 'Insurance',
        permissions: [
          'Insurance View',
          'Insurance Edit',
          'Insurance Create',
          'Insurance Delete',
        ],
      },
      {
        categoryName: 'Merchandise',
        permissions: [
          'Merchandise View',
          'Merchandise Edit',
          'Merchandise Create',
          'Merchandise Delete',
        ],
      },
      {
        categoryName: 'Rental',
        permissions: [
          'Rental View',
          'Rental Edit',
          'Rental Create',
          'Rental Delete',
        ],
      },
      {
        categoryName: 'Tenant',
        permissions: [
          'Tenant View',
          'Tenant Edit',
          'Tenant Create',
          'Tenant Delete',
        ],
      },
    ];

    for (const data of permissionData) {
      const [category] = await PermissionCategory.findOrCreate({
        where: { name: data.categoryName },
        defaults: { name: data.categoryName },
      });

      for (const permissionName of data.permissions) {
        await Permission.findOrCreate({
          where: { name: permissionName, permissionCategoryId: category.id },
          defaults: {
            name: permissionName,
            permissionCategoryId: category.id,
          },
        });
      }
    }
  }

  public async seedFilters() {
    const filterData: any = [
      {
        filterName: 'Features',
        options: [
          '1st Floor',
          '2nd Floor',
          'Available Online',
          'Climate',
          'Drivethrough',
          'No Electricity',
          'Non-Climate',
          'Outside Level',
          'Rollup',
          'Special',
          'Stair',
          'Street Level',
        ],
        isRequired: true,
        isMultiple: true,
      },
      {
        filterName: 'Unit Type',
        options: ['Drive up', 'Indoor'],
        isRequired: true,
        isMultiple: false,
      },
    ];

    for (const data of filterData) {
      const [filter] = await Filter.findOrCreate({
        where: { name: data.filterName },
        defaults: {
          name: data.filterName,
          isRequired: data.isRequired,
          allowMultipleChoice: data.isMultiple,
        },
      });

      for (const optionName of data.options) {
        await FilterOption.findOrCreate({
          where: { name: optionName, filterId: filter.id },
          defaults: {
            name: optionName,
            filterId: filter.id,
          },
        });
      }

      const facilities = await Facility.findAll({
        attributes: ['id'],
      });

      for (const facility of facilities) {
        await FacilityFilters.findOrCreate({
          where: { facilityId: facility.id, filterId: filter.id },
          defaults: {
            facilityId: facility.id,
            filterId: filter.id,
          },
        });
      }
    }
  }
}
