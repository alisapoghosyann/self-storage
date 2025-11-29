import { envVar } from '@/config';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

@Injectable()
export class FileGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.get<boolean>(
      'isPublic',
      context.getHandler()
    );

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const fileName = this.getNameOfFile(request);

    const isDocType = this.isDocType(fileName as string);

    if (isDocType) {
      const token = this.extractTokenFromHeader(request);

      if (!token) {
        throw new UnauthorizedException();
      }

      if (!envVar.TOKEN.accessSecret) {
        throw new InternalServerErrorException(
          'Access secret not configured. Please check your environment variables.'
        );
      }

      // permission validation here

      try {
        const payload = await this.jwtService.verifyAsync(token, {
          secret: envVar.TOKEN.accessSecret,
        });

        request['user'] = payload;
      } catch {
        throw new UnauthorizedException();
      }
    }

    return true;
  }

  private getNameOfFile(request: Request) {
    const fileName = request.query.name;

    if (!fileName) {
      throw new NotFoundException('File Name is missing');
    }

    return fileName;
  }

  private isDocType(name: string) {
    const splitted = name.split('_');

    return splitted[1] === 'docs';
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
