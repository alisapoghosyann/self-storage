import { FacilityFilterQueryDto, PageQueryDto } from '@/common/dtos';
import { parseFacilityIdQuery } from '@/common/helpers/parseToNumbers.helper';
import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
} from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  IsArray,
  IsBoolean,
  IsOptional,
  IsNumber,
} from 'class-validator';
import { TenantTypeEnum } from '../entities/tenant.entity';

export class CheckNameQueryDto {
  @ApiProperty({ type: String, example: 'FirstName' })
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @ApiProperty({ type: String, example: 'LastName' })
  @IsNotEmpty()
  @IsString()
  lastName!: string;
}

export class PhoneNumbersQueryDto {
  @ApiProperty({
    type: String,
    isArray: true,
    required: true,
    example: ['+1_1279834827190', '+1_32476413254'],
  })
  @IsArray()
  @IsNotEmpty()
  @Transform(({ value }) => {
    return typeof value === 'string' ? [value] : value;
  })
  @IsString({ each: true })
  phoneNumbers!: string[];
}

export class UploadHashQuery {
  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  uploadHash!: string;
}

export class TenantSideQueryDto {
  @ApiProperty({ type: Boolean })
  @Transform(({ value }) => {
    return value === 'true';
  })
  @IsBoolean()
  isFromTenant!: boolean;
}

export class TenantSideAndFacilitiesQueryDto extends IntersectionType(
  TenantSideQueryDto,
  FacilityFilterQueryDto
) {}

export class TenantGetAllQueryDto extends IntersectionType(
  PageQueryDto,
  FacilityFilterQueryDto
) {
  @ApiPropertyOptional({ type: String, description: 'Unit name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ type: String, enum: TenantTypeEnum })
  @IsString()
  type!: TenantTypeEnum;
}
