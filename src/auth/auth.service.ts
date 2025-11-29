import { UserCompanyService } from './../user/user-company.service';
import { authMsgs, cookieExpTimes, ExpirationTimes } from '@/auth/constants';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { UserService } from '@/user/user.service';
import { userMsgs } from '@/user/constants';
import { MailService } from '@/mail/mail.service';
import { GlobalCompany } from '@/company/entities/global_companies.entity';
import { JwtService } from '@nestjs/jwt';
import { envVar } from '@/config';
import { UserRoleEnum, UserRoleType } from '@/user/user.type';
import {
  GlobalCompaniesPortalUsers,
  UsersStatusEnum,
} from '@/user/entities/global_companies_portal_users.entity';
import { Response } from 'express';
import { EmailPassDto, PasswordDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly mailService: MailService,
    private readonly userCompanyService: UserCompanyService,
    private jwtService: JwtService
  ) {}

  async checkUserAuthToken(token: string) {
    try {
      if (!token) {
        throw new BadRequestException(authMsgs.tokenMissing);
      }

      jwt.verify(token, envVar.TOKEN.authSecret);
      return { message: authMsgs.tokenCorrect };
    } catch (error: unknown) {
      if (error) {
        throw new GoneException(authMsgs.tokenExpired);
      }
    }
  }

  async registerNewUser(payload: PasswordDto, token: string) {
    let userDataFromToken: any;

    try {
      userDataFromToken = jwt.verify(token, envVar.TOKEN.authSecret);
    } catch (error: unknown) {
      if (error) {
        throw new GoneException(authMsgs.authTokenExpired);
      }
    }

    if (userDataFromToken) {
      await this.userService.registerUser({
        ...userDataFromToken,
        ...payload,
      });
    }
    return { message: userMsgs.created };
  }

  async login(payload: EmailPassDto, res: Response) {
    const user: any = await this.userCompanyService.getPortalUser({
      email: payload.email.toLowerCase(),
    });

    if (!user) {
      throw new NotFoundException(authMsgs.invalidEmailOrPassword);
    }

    const isSuperAdmin = await this.userCompanyService.isAdmin({
      email: payload.email.toLowerCase(),
    });

    if (
      !isSuperAdmin &&
      user.globalCompaniesPortalUsers.every(
        (company: GlobalCompaniesPortalUsers) =>
          company.status === UsersStatusEnum.deactivated
      )
    ) {
      throw new ConflictException(authMsgs.inactiveAccount);
    }

    const isPasswordValid = await bcrypt.compare(
      payload.password,
      user.password
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(authMsgs.invalidEmailOrPassword);
    }

    const companyUser = isSuperAdmin
      ? user['id']
      : await this.userCompanyService.getDefaultCompanyUserByPortalId(user.id);

    const company = isSuperAdmin
      ? null
      : ((await this.userCompanyService.getUserDefaultCompanyById(
          user.id,
          false
        )) as GlobalCompany);
    let isCompanyAdmin = false;

    if (!isSuperAdmin && company) {
      isCompanyAdmin = await this.userCompanyService.isAdmin({
        email: user.email,
        companyId: company.id,
      });
    }

    const { accessToken, refreshToken } = await this.generateNewToken(
      companyUser['id'],
      user.email,
      isCompanyAdmin
        ? UserRoleEnum.COMPANY_ADMIN
        : isSuperAdmin
          ? UserRoleEnum.SUPER_ADMIN
          : UserRoleEnum.USER
    );

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'none',
      maxAge: cookieExpTimes.refreshToken,
    });
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'none',
      maxAge: cookieExpTimes.accessToken,
    });

    await this.userService.changeRefreshToken(user['id'], refreshToken);

    return res.json({
      message: authMsgs.loginSuccessful,
      userId: user['id'],
      refreshToken: refreshToken,
      accessToken: accessToken,
      companyId: company?.id,
      companyName: company?.name,
      companyLogo: company?.logo,
      currency: company?.currency,
      isAdmin: !!(isSuperAdmin || isCompanyAdmin),
    });
  }

  async logout(userId: number) {
    const portalUser = await this.userCompanyService.getPortalUser({
      userId,
    });

    if (portalUser) {
      await this.userService.changeRefreshToken(portalUser.id, '');
    }

    return { message: authMsgs.logoutSuccessful };
  }

  async generateNewToken(userId: number, email: string, role: UserRoleType) {
    const accessToken = jwt.sign(
      { userId, email, role },
      envVar.TOKEN.accessSecret,
      {
        expiresIn: ExpirationTimes.ACCESS_TOKEN,
      }
    );

    const refreshToken = jwt.sign(
      { userId, email, role },
      envVar.TOKEN.refreshSecret,
      {
        expiresIn: ExpirationTimes.REFRESH_TOKEN,
      }
    );

    return { refreshToken, accessToken };
  }

  async refreshTokens(userId: number, refToken: string, res: Response) {
    const user = await this.userService.getUserByTokenAndId(
      userId as number,
      refToken
    );

    if (!user) {
      throw new ForbiddenException(authMsgs.accessDenied);
    }

    const role =
      user.portalUser.email === envVar.ADMIN.email
        ? UserRoleEnum.SUPER_ADMIN
        : user.isCompanyAdmin
          ? UserRoleEnum.COMPANY_ADMIN
          : UserRoleEnum.USER;

    const { accessToken } = await this.generateNewToken(
      userId,
      user.portalUser.email,
      role
    );

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: envVar.NODE_ENV === 'production',
      sameSite: 'none',
      maxAge: cookieExpTimes.accessToken,
    });

    return {
      message: authMsgs.tokenUpdated,
      accessToken,
    };
  }

  async forgotPassword(email: string) {
    const user = await this.userService.getUserByEmail(email);
    const portalUser: any = await this.userCompanyService.getPortalUser({
      email: email.toLowerCase(),
    });

    if (!user) {
      throw new NotFoundException(userMsgs.notFound);
    }

    const generatedHash = jwt.sign(
      {
        email: portalUser.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      envVar.TOKEN.authSecret,
      {
        expiresIn: ExpirationTimes.RESET_TOKEN,
      }
    );

    const userFullName = `${user.firstName} ${user.lastName}`;

    await this.mailService.sendEmail(
      {
        type: 'reset',
        data: { fullName: userFullName.trim(), email: portalUser.email },
      },
      { email: portalUser.email, hashOrUrl: generatedHash }
    );

    portalUser.resetToken = generatedHash;
    await portalUser.save();

    return {
      message: authMsgs.resetPassRequestSent,
    };
  }

  async resetPassword(hash: string, password: string) {
    let userDataFromToken: any;
    try {
      userDataFromToken = jwt.verify(hash, envVar.TOKEN.authSecret);
    } catch (error: unknown) {
      if (error) {
        throw new GoneException(authMsgs.tokenExpired);
      }
    }

    const user = await this.userService.getUserByEmail(userDataFromToken.email);

    if (!user) {
      throw new NotFoundException(userMsgs.notFound);
    }

    if (!password) {
      throw new BadRequestException(authMsgs.passwordRequired);
    }

    if (user.portalUser.resetToken !== hash) {
      throw new BadRequestException(authMsgs.invalidToken);
    }

    const passwordIsSame = await bcrypt.compare(
      password,
      user.portalUser.password
    );

    if (passwordIsSame) {
      throw new ConflictException(authMsgs.passwordIsSame);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const portalUser = await this.userCompanyService.getPortalUser({
      email: userDataFromToken.email,
    });

    if (!portalUser) {
      throw new NotFoundException('Portal user not found');
    }

    portalUser.password = hashedPassword;
    portalUser.resetToken = null;

    await portalUser.save();

    return { message: authMsgs.passwordChanged };
  }

  async resendInvitationRequest(email: string) {
    const userData = await this.userService.getUserByEmail(email);

    const companyAdminData =
      await this.userCompanyService.getCompanyAdminForUser(userData.id);

    const adminFullName = companyAdminData.lastName
      ? `${companyAdminData.firstName} ${companyAdminData.lastName}`
      : companyAdminData.firstName;

    if (userData?.status !== 'pending') {
      throw new ConflictException('Current user is not New Member');
    }

    const hash = jwt.sign(
      {
        email: userData.portalUser.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
      },
      envVar.TOKEN.authSecret,
      {
        expiresIn: ExpirationTimes.AUTH_TOKEN,
      }
    );

    userData.portalUser.registerToken = hash;
    await userData.save();

    const userFullname = `${userData.firstName} ${userData.lastName}`;
    await this.mailService.sendEmail(
      {
        type: 'invitation',
        data: {
          fullName: userFullname,
          companyAdminFullName: adminFullName,
          companyName: companyAdminData.companyName,
        },
      },
      { email: userData.portalUser.email, hashOrUrl: hash }
    );

    return { message: 'Invitation sent' };
  }

  async requestNewInvitationToken(email: string) {
    const user = await this.userService.getUserByEmail(email);

    if (
      user &&
      !(user.status === 'pending' || user?.portalUser.registerToken)
    ) {
      throw new BadRequestException(
        'Action not permitted. Please ensure your account information is correct or contact support for assistance.'
      );
    }

    if (user && user.status === 'pending') {
      const companyAdmin = await this.userCompanyService.getCompanyAdminForUser(
        user.id
      );

      await this.mailService.sendEmail(
        {
          type: 'expirationLink',
          data: {
            fullName: user.lastName
              ? `${user.firstName} ${user.lastName}`
              : user.firstName,
            companyAdminFullName: companyAdmin.lastName
              ? `${companyAdmin.firstName} ${companyAdmin.lastName}`
              : companyAdmin.firstName,
          },
        },
        { email: user.portalUser.email, toAdmin: true }
      );
    }
  }

  async decodeToken(accessToken: string) {
    try {
      const token = await this.jwtService.verifyAsync(accessToken, {
        secret: envVar.TOKEN.accessSecret,
      });
      return token;
    } catch (error) {
      return null;
    }
  }
}
