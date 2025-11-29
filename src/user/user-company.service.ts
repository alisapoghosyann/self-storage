import { PhoneNumbers } from '../personal-information/entities/phone.entity';
import {
  GlobalCompaniesPortalUsers,
  UsersStatusEnum,
} from '@/user/entities/global_companies_portal_users.entity';
import { PermissionService } from './../permission/permission.service';
import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PortalUser } from './entities/portal_users.entity';
import * as bcrypt from 'bcrypt';
import { userMsgs } from './constants';
import { CompanyService } from '@/company/company.service';
import { GlobalCompany } from '@/company/entities/global_companies.entity';
import { UserFacilityPermission } from '@/permission/entities/user_facility_permissions.entity';
import { UserFacilities } from '@/permission/entities/user_facilities.entity';
import { CreateCompanyAdminDto } from './dtos/company-admin.dto';
import { envVar } from '@/config';
import { PUserGetType } from './user.type';

@Injectable()
export class UserCompanyService {
  constructor(
    private readonly companyService: CompanyService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService
  ) {}

  async getDefaultCompanyUserByPortalId(portalUserId: number) {
    const user = await GlobalCompaniesPortalUsers.findOne({
      where: { portalUserId, defaultCompany: true },
    });

    if (!user) {
      throw new NotFoundException('Entered User dont have default company');
    }

    return user;
  }

  async createCompanyAdmin(
    data: CreateCompanyAdminDto,
    companyId: number
  ): Promise<{ message: string; userId: number }> {
    try {
      const existingUser = await PortalUser.findOne({
        where: { email: data.email },
      });

      if (existingUser) {
        throw new ConflictException(userMsgs.alreadyExist);
      }

      const existingCompanyAdmin = await GlobalCompaniesPortalUsers.findOne({
        where: { globalCompanyId: companyId, isCompanyAdmin: true },
      });

      if (existingCompanyAdmin) {
        throw new ConflictException('Current company admin already exists');
      }

      const hashedPassword = await bcrypt.hash(data.password, 10);

      const newUser = await PortalUser.create({
        email: data.email,
        password: hashedPassword,
        requirePasswordReset: false,
      });

      const companyUser = await GlobalCompaniesPortalUsers.create({
        portalUserId: newUser.id,
        globalCompanyId: companyId,
        isCompanyAdmin: true,
        jobTitle: data.jobTitle,
        lastName: data.lastName || '',
        firstName: data.firstName,
        defaultCompany: true,
        status: UsersStatusEnum.active,
      } as GlobalCompaniesPortalUsers);

      await Promise.all(
        data.phone.map((phone) => {
          PhoneNumbers.create({
            phoneCountryCode: phone.phoneCountryCode,
            phoneNumber: phone.phoneNumber,
            extension: phone.extension,
            SMSCapable: phone.SMSCapable,
            globalCompaniesPortalUsersId: companyUser.id,
          });
        })
      );
      return {
        message: userMsgs.accountCreated,
        userId: companyUser.id,
      };
    } catch (error) {
      throw error;
    }
  }

  async changeCompanyAdmin(
    userId: number,
    facilityPermissions?: any
  ): Promise<GlobalCompaniesPortalUsers> {
    const globalCompanyUser = await GlobalCompaniesPortalUsers.findByPk(
      userId,
      {
        include: { model: PortalUser, as: 'portalUser' },
      }
    );

    if (!globalCompanyUser) {
      throw new NotFoundException(
        'Company User With Entered user was Not Found'
      );
    }

    const oldAdmin = await GlobalCompaniesPortalUsers.findOne({
      where: {
        globalCompanyId: globalCompanyUser.globalCompanyId,
        isCompanyAdmin: true,
      },
      include: [
        {
          model: PortalUser,
          include: [
            {
              model: UserFacilities,
              include: [
                {
                  model: UserFacilityPermission,
                  as: 'facilityPermissions',
                },
              ],
            },
          ],
        },
      ],
    });

    if (oldAdmin) {
      oldAdmin.update({
        isCompanyAdmin: false,
      });

      if (!facilityPermissions?.length) {
        throw new BadRequestException('Need to enter the old user facilities');
      }

      await this.permissionService.setUserPermissions(
        oldAdmin.portalUserId,
        oldAdmin.globalCompanyId,
        facilityPermissions
      );
    }

    globalCompanyUser.isCompanyAdmin = true;
    await globalCompanyUser.save();

    return globalCompanyUser;
  }

  async isAdmin({
    email,
    companyId,
    portalUserId,
    companyUserId,
  }: {
    email?: string;
    companyId?: number;
    portalUserId?: number;
    companyUserId?: number;
  }) {
    if (email && email === envVar.ADMIN.email) {
      return true;
    }

    if (email && companyId) {
      const companyAdmin = await GlobalCompaniesPortalUsers.findOne({
        where: {
          isCompanyAdmin: true,
          globalCompanyId: companyId,
        },
        include: {
          model: PortalUser,
          as: 'portalUser',
          where: { email },
        },
      });

      return !!companyAdmin;
    }

    if (portalUserId && companyId) {
      const portalUser = await PortalUser.findByPk(portalUserId);
      if (!portalUser) {
        throw new NotFoundException('User Not Found');
      }

      if (portalUser.email === envVar.ADMIN.email) {
        return true;
      }

      const companyAdmin = await GlobalCompaniesPortalUsers.findOne({
        where: {
          isCompanyAdmin: true,
          globalCompanyId: companyId,
          portalUserId,
        },
      });
      return !!companyAdmin;
    }

    if (companyUserId) {
      const companyUserData = await GlobalCompaniesPortalUsers.findByPk(
        companyUserId,
        {
          include: [{ model: PortalUser, attributes: ['id'] }],
        }
      );

      if (!companyUserData || !companyUserData.portalUser.id) {
        throw new NotFoundException('User Not Found');
      }

      return companyUserData.isCompanyAdmin;
    }

    return false;
  }

  async getCompanyAdmin(companyId: number) {
    const activeCompany = (await this.companyService.getCompanyById(
      companyId,
      false
    )) as GlobalCompany;

    const globalCompanyUser = await GlobalCompaniesPortalUsers.findOne({
      where: {
        isCompanyAdmin: true,
        globalCompanyId: activeCompany.id,
      },
      include: {
        model: PortalUser,
        as: 'portalUser',
        attributes: ['email'],
      },
      attributes: ['portalUserId'],
    });

    if (!globalCompanyUser) {
      throw new NotFoundException(userMsgs.notFound);
    }

    return {
      ...globalCompanyUser.dataValues,
      companyId: activeCompany.id,
      companyName: activeCompany.name,
    };
  }

  async getCompanyAdminForUser(userId: number) {
    const globalCompanyUser = await GlobalCompaniesPortalUsers.findByPk(userId);

    if (!globalCompanyUser) {
      throw new NotFoundException(userMsgs.notFound);
    }

    const companyAdmin = await GlobalCompaniesPortalUsers.findOne({
      where: {
        isCompanyAdmin: true,
        globalCompanyId: globalCompanyUser.globalCompanyId,
      },
      include: [
        {
          model: PortalUser,
          as: 'portalUser',
          attributes: ['email'],
        },
        {
          model: GlobalCompany,
          as: 'globalCompany',
          attributes: ['id'],
        },
      ],
    });

    if (!companyAdmin) {
      throw new NotFoundException('Company Admin not Found');
    }

    return {
      ...companyAdmin.dataValues,
      companyId: companyAdmin.globalCompanyId,
      companyName: companyAdmin.globalCompany.name,
    };
  }

  async getPortalUser({
    userId,
    email,
    portalUserId,
    registerToken,
  }: PUserGetType): Promise<PortalUser> {
    let user = null;
    if (portalUserId) {
      user = await PortalUser.findByPk(portalUserId, {
        include: { model: GlobalCompaniesPortalUsers },
      });
    }

    if (email) {
      user = await PortalUser.findOne({
        where: { email },
        include: { model: GlobalCompaniesPortalUsers },
      });
    }

    if (userId) {
      const companyUser = await GlobalCompaniesPortalUsers.findByPk(userId, {
        include: { model: PortalUser },
      });

      if (!companyUser) {
        throw new NotFoundException('Company user not found');
      }

      user = companyUser.portalUser.dataValues;
    }

    if (registerToken) {
      user = await PortalUser.findOne({ where: { registerToken } });
    }

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async getUserDefaultCompanyById(portalUserId: number, onlyId: boolean) {
    const companyUser = await GlobalCompaniesPortalUsers.findOne({
      where: {
        portalUserId: portalUserId,
        defaultCompany: true,
      },
    });

    if (!companyUser) {
      throw new NotFoundException(userMsgs.notFound);
    }

    if (onlyId) {
      return companyUser.globalCompanyId;
    }

    const defaultCompany = await this.companyService.getCompanyById(
      companyUser.globalCompanyId,
      false
    );

    if (!defaultCompany) {
      throw new NotFoundException('Company Not Found');
    }

    return defaultCompany;
  }
}
