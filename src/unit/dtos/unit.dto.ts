import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateUnitFilters {
  @ApiProperty({
    type: Number,
    description: 'Filter Id',
    example: 1,
  })
  @IsNumber()
  filterId!: number;

  @ApiProperty({
    type: Array,
    isArray: true,
    description: 'Options',
    example: [1],
  })
  @IsArray()
  selectedOptions!: number[];
}

export class CreateUnitDto {
  @ApiProperty({
    description: 'Name of the unit',
    example: 'Unit A',
  })
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiProperty({
    description: 'facility ID associated with the unit',
    type: Number,
    example: 1,
  })
  @IsNumber()
  facilityId!: number;

  @ApiProperty({
    description: 'Pricing group for the unit',
    example: 1,
  })
  @IsNumber()
  pricingGroupId!: number;

  @ApiProperty({
    description: 'Entered unit dimensions ID',
    example: 1,
  })
  @IsNumber()
  unitDimensionsId!: number;

  @ApiProperty({
    description: 'Whether the unit is rentable',
    example: true,
  })
  @IsBoolean()
  rentable!: boolean;

  @ApiProperty({
    description: 'Reason for being rentable, if applicable',
    example: 'Available for leasing',
  })
  @IsString()
  rentableReason!: string;

  @ApiProperty({
    description: 'Width of the unit',
    example: 5,
  })
  @Type(() => Number)
  @IsNumber()
  width!: string;

  @ApiProperty({
    description: 'Height of the unit',
    example: 3,
  })
  @Type(() => Number)
  @IsNumber()
  height!: string;

  @ApiProperty({
    type: CreateUnitFilters,
    isArray: true,
    required: true,
    example: [
      { filterId: 1, selectedOptions: [1, 2, 4] },
      { filterId: 2, selectedOptions: [2] },
    ],
  })
  @IsArray()
  filters!: CreateUnitFilters[];
}

export class UpdateUnitDto {
  @ApiProperty({
    description: 'Name of the unit',
    example: 'Unit A',
  })
  @IsString()
  name!: string;

  @ApiProperty({
    description: 'facility ID associated with the unit',
    type: Number,
    example: 1,
  })
  @IsNumber()
  facilityId!: number;

  @ApiProperty({
    description: 'Pricing group for the unit',
    example: 'Premium',
  })
  @IsNumber()
  pricingGroupId!: number;

  @ApiProperty({
    description: 'Whether the unit is rentable',
    example: true,
  })
  @IsBoolean()
  rentable!: boolean;

  @ApiProperty({
    description: 'Reason for being rentable, if applicable',
    example: 'Available for leasing',
  })
  @IsString()
  rentableReason!: string;

  @ApiProperty({
    description: 'Entered unit dimensions ID',
    example: 1,
  })
  @IsNumber()
  unitDimensionsId!: number;

  @ApiProperty({
    description: 'Width of the unit',
    example: 5,
  })
  @Type(() => Number)
  @IsNumber()
  width!: string;

  @ApiProperty({
    description: 'Height of the unit',
    example: 3,
  })
  @Type(() => Number)
  @IsNumber()
  height!: string;

  @ApiProperty({
    type: CreateUnitFilters,
    isArray: true,
    required: true,
    example: [
      { filterId: 1, selectedOptions: [1, 2, 4] },
      { filterId: 2, selectedOptions: [2] },
    ],
  })
  @IsArray()
  filters!: CreateUnitFilters[];
}
