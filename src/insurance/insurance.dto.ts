import { CompanyIdDto } from '@/common';
import { GetAllWithNameDto } from '@/common/dtos/query.dto';
import { BadRequestException, Optional } from '@nestjs/common';
import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class CreateTiersDto {
  @ApiProperty({ type: Number, required: true, example: 1000 })
  @IsNumber()
  @Transform(({ value }) => {
    if (Number.isNaN(Number(value))) {
      throw new BadRequestException('Wrong entered number type');
    }

    return Number(value) * 100;
  })
  coverageAmount!: number;

  @ApiProperty({ type: Number, required: true, example: 200 })
  @IsNumber()
  @Transform(({ value }) => {
    if (Number.isNaN(Number(value))) {
      throw new BadRequestException('Wrong entered number type');
    }

    return Number(value) * 100;
  })
  premiumAmount!: number;
}

export class UpdateTiersDto extends PartialType(CreateTiersDto) {
  @ApiPropertyOptional({ type: Number, required: false, example: 1 })
  @Optional()
  @IsOptional()
  @IsNumber()
  id?: number;
}

export class CreateInsuranceDto {
  @ApiProperty({
    type: Number,
    isArray: true,
    example: [1, 2, 3],
  })
  @IsArray()
  facilityIds!: number[];

  @ApiProperty({ type: String, required: true, example: 'Example Insurance' })
  @IsString()
  name!: string;

  @ApiProperty({ type: [CreateTiersDto], required: true })
  @IsArray()
  tiers!: CreateTiersDto[];
}

export class UpdateInsuranceDto extends PartialType(
  OmitType(CreateInsuranceDto, ['tiers'] as const)
) {
  @ApiPropertyOptional({
    type: Boolean,
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isCompanyDefault?: boolean;

  @ApiProperty({ type: [UpdateTiersDto], required: false })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateTiersDto)
  tiers?: UpdateTiersDto[];
}

export class UpdateSettingsDto {
  @ApiProperty({ type: Boolean, required: true, example: true })
  @IsBoolean()
  externalInsurance!: boolean;

  @ApiProperty({ type: Boolean, required: true, example: true })
  @IsBoolean()
  declineInsurance!: boolean;
}

export class InsuranceCompIdDto extends CompanyIdDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  insuranceId!: number;
}

export class GetAllInsurancesQueryDto extends GetAllWithNameDto {
  @ApiPropertyOptional({ type: Boolean })
  @Transform(({ value }) => {
    return value === 'true';
  })
  @IsOptional()
  @IsBoolean()
  isOnlyNames?: boolean;
}
