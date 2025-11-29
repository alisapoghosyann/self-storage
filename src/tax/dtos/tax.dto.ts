import { IsAtLeastOneDefined } from '@/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsArray, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateTaxDto {
  @ApiProperty({ type: String, example: 'Administration' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({ type: String, example: 'This fee is for ...' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ type: String, example: '30' })
  @Transform(({ value }) => {
    if (value === '') {
      return undefined;
    }
    const num = Number(value);
    return Number.isNaN(num) ? undefined : num;
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  rentalRate?: number;

  @ApiProperty({ type: String, example: '20' })
  @Transform(({ value }) => {
    if (value === '') {
      return undefined;
    }
    const num = Number(value);
    return Number.isNaN(num) ? undefined : num;
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  merchandiseRate?: number;

  @ApiProperty({ type: String, example: '10' })
  @Transform(({ value }) => {
    if (value === '') {
      return undefined;
    }
    const num = Number(value);
    return Number.isNaN(num) ? undefined : num;
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  feeRate?: number;

  @ApiProperty({ type: Number, isArray: true, example: [1, 2] })
  @IsArray()
  facilityIds!: number[];

  @IsAtLeastOneDefined(['rentalRate', 'merchandiseRate', 'feeRate'], {
    message:
      'At least one of rentalRate, merchandiseRate, or feeRate must be provided and valid',
  })
  checkAtLeastOne?: any;
}

export class EditTaxDto {
  @ApiPropertyOptional({ type: String, example: 'Administration' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ type: String, example: 'This fee is for ...' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ type: String, example: '30' })
  @Transform(({ value }) => {
    if (value === '') {
      return undefined;
    }
    const num = Number(value);
    return Number.isNaN(num) ? undefined : num;
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  rentalRate?: number;

  @ApiProperty({ type: String, example: '20' })
  @Transform(({ value }) => {
    if (value === '') {
      return undefined;
    }
    const num = Number(value);
    return Number.isNaN(num) ? undefined : num;
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  merchandiseRate?: number;

  @ApiProperty({ type: String, example: '10' })
  @Transform(({ value }) => {
    if (value === '') {
      return undefined;
    }
    const num = Number(value);
    return Number.isNaN(num) ? undefined : num;
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  feeRate?: number;

  @ApiPropertyOptional({ type: Number, isArray: true, example: [1, 2] })
  @IsOptional()
  @IsArray()
  facilityIds?: number[];

  @IsAtLeastOneDefined(['rentalRate', 'merchandiseRate', 'feeRate'], {
    message:
      'At least one of rentalRate, merchandiseRate, or feeRate must be provided and valid',
  })
  checkAtLeastOne?: any;
}
