import { OptionalRentalIdDto, RentalIdDto } from '@/rental/dtos';
import { CompanyIdDto } from '@/common';
import { BadRequestException } from '@nestjs/common';
import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
} from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class TenantIdDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  @IsNotEmpty()
  @Transform(({ value }) => {
    const data = Number(value);

    if (Number.isNaN(data)) {
      throw new BadRequestException('Tenant id must be number');
    }

    return data;
  })
  @Type(() => Number)
  tenantId!: number;
}

export class OptionalTenantIdDto {
  @ApiPropertyOptional({ type: Number })
  @IsNumber()
  @IsOptional()
  @Transform(({ value }) => {
    console.log(value, 'VALUE');
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      value === 'undefined'
    )
      return undefined;

    const data = Number(value);
    if (Number.isNaN(data)) {
      throw new BadRequestException('Tenant id must be a number');
    }
    return data;
  })
  tenantId?: number;
}

export class TenantCompIdDto extends IntersectionType(
  TenantIdDto,
  CompanyIdDto
) {}

export class OptTenantCompIdDto extends IntersectionType(
  OptionalTenantIdDto,
  CompanyIdDto
) {}

export class OptRentalAndTenantId extends IntersectionType(
  OptionalTenantIdDto,
  OptionalRentalIdDto,
  CompanyIdDto
) {}

export class TenantAndOptRentalId extends IntersectionType(
  TenantIdDto,
  OptionalRentalIdDto,
  CompanyIdDto
) {}

export class TenantRentalIdDto extends IntersectionType(
  TenantIdDto,
  RentalIdDto,
  CompanyIdDto
) {}
