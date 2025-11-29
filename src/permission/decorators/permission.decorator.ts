import { StagesEnum } from '@/common';
import { SetMetadata } from '@nestjs/common';

export interface IPermissionDecorator {
  facilityByModels: boolean;
  name: string;
  stage?: StagesEnum;
}

export const PermissionCheck = (permissions: IPermissionDecorator) =>
  SetMetadata('permissions', permissions);
