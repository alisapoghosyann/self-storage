import { FaciltiyIdDto } from '@/common/dtos';
import { TenantIdDto } from '@/tenant/dtos/index.dto';
import { IntersectionType } from '@nestjs/swagger';

export class CreateRentalDto extends IntersectionType(
  TenantIdDto,
  FaciltiyIdDto
) {}
