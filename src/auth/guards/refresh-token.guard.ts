import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { Reflector } from '@nestjs/core';
import { envVar } from '@/config';

@Injectable()
export class RefreshTokenGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private reflector: Reflector
  ) {}

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.get<boolean>(
      'isPublic',
      context.getHandler()
    );

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const refreshToken =
      request.cookies?.refreshToken ||
      request.cookies?.refresh_token ||
      this.extractBearerToken(request.headers.authorization);

    if (!refreshToken) {
      return false;
    }

    try {
      const user = this.jwtService.verify(refreshToken, {
        secret: envVar.TOKEN.refreshSecret,
      });

      request.user = { ...user, refreshToken };
      return true;
    } catch (err: unknown) {
      if (err) {
      }

      return false;
    }
  }

  private extractBearerToken(authorization?: string): string | null {
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return null;
    }
    return authorization.split(' ')[1];
  }
}
