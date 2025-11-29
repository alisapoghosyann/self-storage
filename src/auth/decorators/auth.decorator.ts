import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AccessTokenGuard } from '../guards/access-token.guard';
import { AdminGuard } from '../guards/admin.guard';
import { SuperAdminGuard } from '../guards/super-admin.guard';
import { PermissionGuard } from '../guards/permission.guard';

export const IsAuth = () => {
  return applyDecorators(ApiBearerAuth(), UseGuards(AccessTokenGuard));
};

export const IsAuthWithPerm = () => {
  return applyDecorators(
    ApiBearerAuth(),
    UseGuards(AccessTokenGuard, PermissionGuard)
  );
};

export const IsAuthAdmin = () => {
  return applyDecorators(
    ApiBearerAuth(),
    UseGuards(AccessTokenGuard, AdminGuard)
  );
};

export const IsAuthSuperAdmin = () => {
  return applyDecorators(
    ApiBearerAuth(),
    UseGuards(AccessTokenGuard, SuperAdminGuard)
  );
};
