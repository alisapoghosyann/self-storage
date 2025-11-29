import { getS3FileUrl } from '@/data-handler/helpers/s3-keygen.helper';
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
import * as jwt from 'jsonwebtoken';
import { ExpirationTimes } from '@/auth/constants';
import { ConfigService } from '@nestjs/config';
import { MailService } from '@/mail/mail.service';
import { userMsgs } from './constants';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import { Op } from 'sequelize';
import { UserFacilityPermission } from '@/permission/entities/user_facility_permissions.entity';
import { PhoneNumbers } from '@/personal-information/entities/phone.entity';
import { UserCompanyService } from './user-company.service';
import { Permission } from '@/permission/entities/permissions.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { UserFacilities } from '@/permission/entities/user_facilities.entity';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import {
  ChangePortalUserDto,
  PartialInitiatePortalUserDto,
  ToggleUserStatusDto,
} from './dtos/portal-user.dto';

@Injectable()
export class UserService {
  private authSecretKey: string;
  private superAdminEmail: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    private readonly dataHandlerService: DataHandlerService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService
  ) {
    this.authSecretKey =
      this.configService.get<string>('TOKEN.authSecret') || '';
    this.superAdminEmail = this.configService.get<string>('ADMIN.email') || '';
  }

  async sendInvitationToUser(
    data: PartialInitiatePortalUserDto
  ): Promise<{ message: string; userId: number }> {
    let existingUser = await PortalUser.findOne({
      where: { email: data.email },
    });

    let companyIdOfExisitingUser = null;
    let userIdOfExistingUser = null;

    if (!data.companyId) {
      const newCompanyUser = await GlobalCompaniesPortalUsers.findOne({
        where: { status: 'pending' },
        include: { model: PortalUser, where: { email: data.email } },
      });

      if (!newCompanyUser) {
        throw new BadRequestException(
          'User with that email is ended his registration or doesnt exist'
        );
      }

      companyIdOfExisitingUser = newCompanyUser.globalCompanyId;
      userIdOfExistingUser = newCompanyUser.id;
    }

    if (existingUser && data.companyId) {
      const existInCompany = await GlobalCompaniesPortalUsers.findOne({
        where: {
          globalCompanyId: data.companyId,
        },
        include: {
          model: PortalUser,
          as: 'portalUser',
          where: { email: data.email },
        },
      });

      if (existInCompany) {
        throw new ConflictException(
          'Current User is already in entered company'
        );
      }
    }

    const hash = jwt.sign(
      {
        email: data.email.trim().toLowerCase(),
        companyId: data.companyId,
        fistName: data.firstName,
        lastName: data.lastName,
      },
      this.authSecretKey,
      {
        expiresIn: ExpirationTimes.AUTH_TOKEN,
      }
    );

    if (!data.companyId && !existingUser) {
      throw new ConflictException(
        'Something went wrong in user invitation process'
      );
    }

    const companyAdminData = await this.userCompanyService.getCompanyAdmin(
      data.companyId || (companyIdOfExisitingUser as number)
    );

    let isDefaultCompany = true;

    if (!existingUser) {
      existingUser = await PortalUser.create({
        email: data.email.trim().toLowerCase(),
        password: '',
        registerToken: hash,
      });
    } else {
      isDefaultCompany = false;
      existingUser.registerToken = hash;
      await existingUser.save();
    }
    const userFullname = `${data.firstName} ${data.lastName}`;

    await this.mailService.sendEmail(
      {
        type: 'invitation',
        data: {
          fullName: userFullname,
          companyAdminFullName: companyAdminData.lastName
            ? `${companyAdminData.firstName} ${companyAdminData.lastName}`
            : companyAdminData.firstName,
          companyName: companyAdminData.companyName,
        },
      },
      { email: data.email.trim().toLowerCase(), hashOrUrl: hash }
    );

    if (data.companyId) {
      const newCompanyUser = await GlobalCompaniesPortalUsers.create({
        firstName: data.firstName,
        lastName: data.lastName || '',
        portalUserId: existingUser.id,
        globalCompanyId: companyAdminData.companyId,
        status: UsersStatusEnum.pending,
        jobTitle: data.jobTitle,
        defaultCompany: isDefaultCompany,
      } as GlobalCompaniesPortalUsers);

      if (data.permissions) {
        await this.permissionService.setUserPermissions(
          existingUser.id,
          companyAdminData.companyId,
          data.permissions
        );
      }

      if (data.phone) {
        await Promise.all(
          data.phone.map((phone) => {
            PhoneNumbers.create({
              phoneCountryCode: phone.phoneCountryCode,
              phoneNumber: phone.phoneNumber,
              extension: phone.extension,
              SMSCapable: phone.SMSCapable,
              globalCompaniesPortalUsersId: newCompanyUser.id,
            });
          })
        );
      }
      return {
        message: userMsgs.accountCreated,
        userId: newCompanyUser.id,
      };
    }

    return {
      message: userMsgs.accountCreated,
      userId: userIdOfExistingUser,
    };
  }

  async registerUser(data: any) {
    const companyUser = await GlobalCompaniesPortalUsers.findOne({
      include: {
        model: PortalUser,
        as: 'portalUser',
        where: {
          email: data.email,
        },
      },
      where: {
        globalCompanyId: data.companyId,
      },
    });

    if (!companyUser) {
      throw new NotFoundException(userMsgs.notFound);
    }

    if (companyUser && companyUser.status !== UsersStatusEnum.pending) {
      throw new ConflictException(
        'The current user has already completed their registration.'
      );
    }

    const portalUser = await PortalUser.findByPk(companyUser.portalUserId);

    if (!portalUser) {
      throw new NotFoundException(userMsgs.notFound);
    }

    if (portalUser.password) {
      const isPasswordValid = await bcrypt.compare(
        data.password,
        portalUser.password
      );

      if (!isPasswordValid) {
        throw new BadRequestException(userMsgs.wrongEnteredPassword);
      }
    } else if (portalUser.password === '') {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      portalUser.password = hashedPassword;
    }

    portalUser.registerToken = null;
    await portalUser.save();

    companyUser.status = UsersStatusEnum.active;
    await companyUser.save();

    return {
      message: userMsgs.accountCreated,
      userId: companyUser.id,
    };
  }

  async getCompanyUserById(id: number) {
    const user = await GlobalCompaniesPortalUsers.findByPk(id, {
      attributes: {
        exclude: ['createdAt', 'updatedAt', 'deletedAt', 'portalUserId'],
      },
      include: [
        {
          model: PortalUser,
          attributes: ['id', 'email'],
          include: [
            {
              model: UserFacilities,
              as: 'facilities',
              include: [
                {
                  model: UserFacilityPermission,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
                  include: [
                    {
                      model: Permission,
                      attributes: {
                        exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          model: PhoneNumbers,
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
        },
      ],
    });

    if (!user) {
      throw new NotFoundException(userMsgs.notFound);
    }

    const userFacilityList = await user.portalUser.facilities.reduce<
      Promise<
        {
          id: number;
          name: string;
          permissions: { id: number; name: string }[];
        }[]
      >
    >(async (accPromise, facilityItem) => {
      const acc = await accPromise;
      const { facilityName, userFacilityPermissions } = facilityItem;

      let facility = acc.find((f) => f.name === facilityName);

      if (!facility) {
        const facilityData = await Facility.findOne({
          where: { name: facilityName },
        });

        if (facilityData) {
          facility = {
            id: facilityData.id,
            name: facilityName,
            permissions: [],
          };
          acc.push(facility);
        }
      }

      if (facility && userFacilityPermissions) {
        userFacilityPermissions.forEach(({ permission }) => {
          facility.permissions.push({
            id: permission.id,
            name: permission.name,
          });
        });
      }

      return acc;
    }, Promise.resolve([]));

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      isCompanyAdmin: user.isCompanyAdmin,
      phoneNumbers: user.phoneNumbers,
      defaultCompany: user.defaultCompany,
      status: user.status,
      jobTitle: user.jobTitle,
      profilePicture: user.profilePicture
        ? getS3FileUrl(user.profilePicture)
        : null,
      email: user.portalUser.email,
      facilityList: userFacilityList,
    };
  }

  async getUserByEmail(email: string): Promise<GlobalCompaniesPortalUsers> {
    const user = await GlobalCompaniesPortalUsers.findOne({
      include: { model: PortalUser, as: 'portalUser', where: { email } },
    });

    if (!user) {
      throw new NotFoundException(userMsgs.notFound);
    }

    return user;
  }

  async getCompanyUserByOptions({
    userId,
    portalUserId,
    refreshToken,
    email,
  }: {
    userId?: number;
    portalUserId?: number;
    refreshToken?: string;
    email?: string;
  }) {
    let user;
    if (email) {
      if (email === this.superAdminEmail) {
        throw new BadRequestException('Current user dont have company account');
      }

      user = await GlobalCompaniesPortalUsers.findOne({
        include: { model: PortalUser, as: 'portalUser', where: { email } },
      });
    }

    if (userId) {
      user = await GlobalCompaniesPortalUsers.findByPk(userId, {
        include: { model: PortalUser, as: 'portalUser' },
      });
    }

    if (portalUserId) {
      user = await GlobalCompaniesPortalUsers.findOne({
        where: { portalUserId },
        include: { model: PortalUser, as: 'portalUser' },
      });
    }

    if (refreshToken) {
      user = await GlobalCompaniesPortalUsers.findOne({
        include: { model: PortalUser, where: { refreshToken } },
      });
    }

    if (!user) {
      throw new NotFoundException(userMsgs.notFound);
    }
    return user;
  }

  async getUserByTokenAndId(userId: number, refreshToken: string) {
    const user = await GlobalCompaniesPortalUsers.findByPk(userId, {
      include: [
        {
          model: PortalUser,
          as: 'portalUser',
          where: { refreshToken },
        },
      ],
    });

    return user;
  }

  async changeRefreshToken(portalUserId: number, refreshToken: string) {
    const user = await PortalUser.findByPk(portalUserId);

    if (!user) {
      throw new NotFoundException(userMsgs.notFound);
    }

    user.refreshToken = refreshToken;
    await user.save();
  }

  async deleteUser(companyUserId: number) {
    const portalUser = await this.userCompanyService.getPortalUser({
      userId: companyUserId,
    });

    await portalUser.destroy();
    return { message: userMsgs.deleted };
  }

  async updateUserData(
    idOfUser: number,
    userData: ChangePortalUserDto,
    { email, userId }: IRequestUser,
    image?: Express.Multer.File
  ) {
    const companyUser = await GlobalCompaniesPortalUsers.findByPk(idOfUser);

    if (!companyUser) {
      throw new NotFoundException(userMsgs.notFound);
    }

    if (image) {
      const profileImageName = (
        await this.dataHandlerService.uploadData([image], {
          addResized: true,
          addDate: true,
        })
      ).originalFileNames[0];

      if (profileImageName && companyUser.profilePicture) {
        await this.dataHandlerService.deleteMany([companyUser.profilePicture]);
      }

      companyUser.profilePicture = profileImageName;
    }

    companyUser.firstName = userData.firstName || companyUser.firstName;
    companyUser.lastName = userData.lastName || companyUser.lastName;
    companyUser.jobTitle = userData.jobTitle || companyUser.jobTitle;

    await PhoneNumbers.destroy({
      where: { globalCompaniesPortalUsersId: companyUser.id },
    });

    if (Array.isArray(userData.phone)) {
      await Promise.all(
        userData.phone.map((phone: any) =>
          PhoneNumbers.create({
            globalCompaniesPortalUsersId: companyUser.id,
            phoneCountryCode: phone.phoneCountryCode,
            phoneNumber: phone.phoneNumber,
            extension: phone.extension || null,
            SMSCapable: phone.SMSCapable || false,
          })
        )
      );
    }

    const isAdmin = await this.userCompanyService.isAdmin({
      companyUserId: userId,
      email,
    });

    if (isAdmin && userData.permissions) {
      const portalUser = await this.userCompanyService.getPortalUser({
        userId: idOfUser,
      });

      await this.permissionService.setUserPermissions(
        portalUser.id,
        companyUser.globalCompanyId,
        userData.permissions
      );
    }

    await companyUser.save();
    return {
      message: userMsgs.updateSuccessful,
      userId: companyUser.id,
    };
  }

  async toggleUserStatusInCompany(id: number, userData: ToggleUserStatusDto) {
    const companyUser = await GlobalCompaniesPortalUsers.findByPk(id, {
      include: {
        model: PortalUser,
        as: 'portalUser',
      },
    });
    if (!companyUser) throw new NotFoundException(userMsgs.notFound);

    companyUser.status = userData.status;
    await companyUser.save();

    const userFullName = companyUser.lastName
      ? `${companyUser.firstName} ${companyUser.lastName}`
      : companyUser.firstName;

    if (userData.status === UsersStatusEnum.active) {
      await this.mailService.sendEmail(
        { type: 'activation', data: { fullName: userFullName } },
        {
          email: companyUser.portalUser.email,
          setLoginLink: true,
          setSupportLink: true,
        }
      );
    } else if (userData.status === UsersStatusEnum.deactivated) {
      await this.mailService.sendEmail(
        { type: 'deactivation', data: { fullName: userFullName } },
        {
          email: companyUser.portalUser.email,
          setSupportLink: true,
        }
      );
    }
  }

  async getUsers(
    companyId: number,
    { email, userId }: IRequestUser,
    name?: string,
    facilityIds?: number[],
    page: number = 1,
    pageSize: number = 10
  ) {
    const whereCondition: any = {};
    if (name) {
      whereCondition[Op.or] = [
        { firstName: { [Op.iLike]: `%${name}%` } },
        { lastName: { [Op.iLike]: `%${name}%` } },
      ];
    }

    const isAdmin = await this.userCompanyService.isAdmin({
      companyUserId: userId,
      email,
    });
    let facilityList: any = [];
    let keysWithView: any = [];

    if (!isAdmin) {
      facilityList = await this.permissionService.getUserFacilitiesByStage(
        email,
        'User',
        companyId
      );

      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('User View')
        )
        .map((facility: { id: number }) => facility.id);
    }

    const offset = (page - 1) * pageSize;
    const facilityCondition: any = {
      globalCompanyId: companyId,
    };

    if (facilityIds && facilityIds.length) {
      const filteredFacilityIds = isAdmin
        ? facilityIds
        : facilityIds.filter((id) => keysWithView.includes(id));

      facilityCondition.facilityId = { [Op.in]: filteredFacilityIds };
    }

    const includes = [
      {
        model: UserFacilities,
        where: facilityCondition,
        as: 'facilities',
        required: !!(facilityIds && facilityIds.length > 0),
        attributes: ['facilityName', 'facilityId'],
      },
      {
        model: UserFacilities,
        as: 'fullFacilities',
        attributes: ['facilityName', 'facilityId'],
      },
    ] as any;

    const { count, rows } = await GlobalCompaniesPortalUsers.findAndCountAll({
      attributes: [
        'id',
        'firstName',
        'lastName',
        'jobTitle',
        'status',
        'createdAt',
      ],
      where: {
        globalCompanyId: companyId,
        ...whereCondition,
      },
      include: [
        {
          model: PhoneNumbers,
          attributes: [
            'phoneCountryCode',
            'phoneNumber',
            'extension',
            'SMSCapable',
          ],
        },
        {
          model: PortalUser,
          required: !!(facilityIds && facilityIds.length > 0),
          as: 'portalUser',
          attributes: ['email'],

          include: includes,
        },
      ],
      distinct: true,
      offset,
      limit: pageSize,
      order: [['createdAt', 'DESC']],
    });

    const data = rows
      .map((user) => {
        let hasMore = false;
        const itemFacilities = [
          ...new Set(
            user.portalUser.fullFacilities.map((facility) => ({
              id: facility.facilityId,
              name: facility.facilityName,
            }))
          ),
        ];

        if (!isAdmin) {
          hasMore = !isAdmin && itemFacilities.length > keysWithView.length;
        }

        const data = {
          ...user.toJSON(),
          email: user.portalUser.email,
          profilePicture: user.profilePicture
            ? getS3FileUrl(user.profilePicture)
            : null,
          phoneNumbers: user.phoneNumbers,
          facilityList: itemFacilities,
          hasMoreFacilities: hasMore,
        };

        if (data.portalUser) {
          delete (data as any).portalUser;
        }
        return data;
      })
      .filter(Boolean);

    return {
      message: userMsgs.dataRetrieved,
      data: data,
      facilityList,
      total: count,
      currentPage: +page,
      totalPages: Math.ceil(count / pageSize),
    };
  }

  async removeUserFromCompany(userId: number, companyId: number) {
    const user = await GlobalCompaniesPortalUsers.findByPk(userId);

    if (!user) {
      throw new NotFoundException(userMsgs.notFound);
    }

    await user.destroy();

    const otherRelations = await GlobalCompaniesPortalUsers.findAll({
      where: {
        portalUserId: userId,
        globalCompanyId: companyId,
      },
    });

    if (!otherRelations.length) {
      await this.deleteUser(userId);
    }

    return { message: 'User Successfully removed from Company' };
  }

  async getUserFacilityIds(companyUserId: number, companyId: number) {
    const companyUserData = await GlobalCompaniesPortalUsers.findByPk(
      companyUserId,
      {
        include: {
          model: PortalUser,
          attributes: ['id'],
        },
      }
    );

    if (!companyUserData) {
      throw new NotFoundException(userMsgs.notFound);
    }

    if (companyUserData.globalCompanyId !== companyId) {
      throw new ConflictException('Not in entered Company');
    }

    const userFacilities = await UserFacilities.findAll({
      where: {
        portalUserId: companyUserData?.portalUser.id,
        globalCompanyId: companyId,
      },

      attributes: ['id', 'facilityId'],
    });

    if (!userFacilities) {
      throw new NotFoundException('Not Found');
    }

    return Array.from(new Set(userFacilities.map((item) => item.facilityId)));
  }

  async checkEmail(email: string, companyId: number) {
    const existingUser = await PortalUser.findOne({
      where: { email },
    });
    if (existingUser && companyId) {
      const existInCompany = await GlobalCompaniesPortalUsers.findOne({
        where: {
          globalCompanyId: companyId,
        },
        include: {
          model: PortalUser,
          as: 'portalUser',
          where: { email },
        },
      });

      if (existInCompany) {
        return {
          message: 'Current User is already in entered company',
          userId: existingUser.id,
          userIdInCompany: existInCompany.id,
        };
      }
    }
    return false;
  }
}
