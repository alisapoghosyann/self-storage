import { PermissionService } from '@/permission/permission.service';
import { UserCompanyService } from '@/user/user-company.service';
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { StagesEnum } from '@/common';
import { IPermissionDecorator } from '@/permission/decorators/permission.decorator';
import { UserService } from '@/user/user.service';
import { IRequestUser } from '../interfaces/request-user.type';
import { UserRoleEnum } from '@/user/user.type';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionService: PermissionService,
    private readonly userService: UserService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.get<boolean>(
      'isPublic',
      context.getHandler()
    );

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();

    if (!request.user) {
      throw new ForbiddenException('User is not authenticated');
    }
    const user: IRequestUser = request.user;

    const requiredPermissions = this.reflector.get<IPermissionDecorator>(
      'permissions',
      context.getHandler()
    );

    if (!Object.keys(requiredPermissions).length) {
      return true;
    }

    const { facilityByModels, name, stage } = requiredPermissions;
    const companyId = this.extractCompanyId(request);

    if (!companyId) {
      throw new ConflictException('Company id is missing');
    }

    if (request.user.role !== UserRoleEnum.USER) {
      return true;
    }

    let itemId;

    if (facilityByModels) {
      itemId = this.getItemIdByStage(request.params, stage as StagesEnum);

      if (!itemId) {
        throw new NotFoundException('Item id is missing');
      }

      if (isNaN(+itemId)) {
        if (stage === StagesEnum.USER) return true;
        throw new BadRequestException('Item id is wrong');
      }
    }

    const facilityIds = facilityByModels
      ? await this.permissionService.getFacilityIdsByStage(
          stage as StagesEnum,
          +itemId,
          companyId
        )
      : this.extractFacilityIds(request);

    if (!facilityIds.length) {
      throw new BadRequestException('Facilities are required');
    }

    if (!facilityByModels && name.includes('VIEW')) {
      return facilityIds.length > 0;
    }

    const userData = await this.userService.getCompanyUserByOptions({
      userId: user.userId,
    });
    if (!companyId) {
      throw new BadRequestException('Company Id is required');
    }

    if (userData.globalCompanyId !== companyId) {
      throw new BadRequestException(
        'You must switch to the selected company to perform this action.'
      );
    }

    const hasAllPermissions = await this.permissionService.hasPermission(
      user.userId,
      name,
      companyId,
      facilityIds
    );

    if (!hasAllPermissions) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }

  private extractCompanyId(request: Request): number | undefined {
    const headerCompanyId = request.headers['company-id'];
    if (headerCompanyId) {
      return Number(headerCompanyId);
    }

    const bodyCompanyId = request.body?.companyId;
    if (bodyCompanyId) {
      return Number(bodyCompanyId);
    }

    const paramCompanyId = request.params?.companyId;
    if (paramCompanyId) {
      return Number(paramCompanyId);
    }

    const segments = request.url.split('companyId=');

    return segments.length > 1
      ? Number(segments[segments.length - 1])
      : undefined;
  }

  private extractFacilityIds(request: Request): number[] {
    const queryFacilityIds = request.query.facilityIds || [
      request.params.facilityId,
    ];

    if (!queryFacilityIds) {
      return [];
    }

    if (Array.isArray(queryFacilityIds)) {
      return queryFacilityIds
        .map((facilityId) => {
          const id = Number(facilityId);
          if (Number.isNaN(id)) {
            throw new BadRequestException('Facility id must be a number');
          }
          return id;
        })
        .filter((id) => id !== 0);
    }

    if (typeof queryFacilityIds === 'string') {
      return queryFacilityIds
        .split(',')
        .map((facilityId) => {
          const id = Number(facilityId.trim());
          if (Number.isNaN(id)) {
            throw new BadRequestException('Facility id must be a number');
          }
          return id;
        })
        .filter((id) => id !== 0);
    }

    return [];
  }

  private getItemIdByStage(params: any, stage: StagesEnum) {
    switch (stage) {
      case StagesEnum.USER:
        return params.userId;
      case StagesEnum.UNIT:
        return params.unitId;
      case StagesEnum.UNIT_SIZE:
        return params.unitSizeId;
      case StagesEnum.PACKAGE:
        return params.packageId;
      case StagesEnum.PRICING:
        return params.pricingId;
      case StagesEnum.FACILITY:
        return params.facilityId;
      case StagesEnum.TENANT:
        return params.tenantId;
      case StagesEnum.RENTAL:
        return params.rentalId;
      case StagesEnum.PERMISSION:
        return params.permissionId;
      case StagesEnum.UNIT_DIMENSIONS:
        return params.unitDimensionsId;
      case StagesEnum.INSURANCE:
        return params.insuranceId;
      case StagesEnum.MERCHANDISE:
        return params.merchandiseId;
      default:
    }
  }
}
