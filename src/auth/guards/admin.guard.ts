import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';
import { IRequestUser } from '../interfaces/request-user.type';
import { UserRoleEnum } from '@/user/user.type';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const user: IRequestUser | undefined = request['user'];

    if (
      !user ||
      !(
        user.role === UserRoleEnum.SUPER_ADMIN ||
        user.role === UserRoleEnum.COMPANY_ADMIN
      )
    ) {
      throw new ForbiddenException('Admins only');
    }

    return true;
  }
}
