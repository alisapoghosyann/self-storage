import { CompanyIdDto } from '@/common';
import { BadRequestException } from '@nestjs/common';
import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
} from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class RentalIdDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  @IsNotEmpty()
  @Transform(({ value }) => {
    const data = Number(value);

    if (Number.isNaN(data)) {
      throw new BadRequestException('Rental id must be number');
    }

    return data;
  })
  @Type(() => Number)
  rentalId!: number;
}

export class OptionalRentalIdDto {
  @ApiPropertyOptional({ type: Number })
  @IsNumber()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') return undefined;

    const data = Number(value);
    if (Number.isNaN(data)) {
      throw new BadRequestException('Rental id must be a number');
    }
    return data;
  })
  @Type(() => Number)
  rentalId?: number;
}

export class RentalSettingsIdDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  @IsNotEmpty()
  @Transform(({ value }) => {
    const data = Number(value);

    if (Number.isNaN(data)) {
      throw new BadRequestException('Rental Settings id must be number');
    }

    return data;
  })
  @Type(() => Number)
  rentalSettingsId!: number;
}

export class RentalCompanyIdDto extends IntersectionType(
  RentalIdDto,
  CompanyIdDto
) {}

export class RentalSettingsCompanyIdDto extends IntersectionType(
  CompanyIdDto,
  RentalSettingsIdDto
) {}
