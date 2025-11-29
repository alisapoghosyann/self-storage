import { IsNumber, IsOptional, IsString, IsArray } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { parseFacilityIdQuery } from '@/common/helpers/parseToNumbers.helper';

export class GetAllUnitsQueryDto {
  @ApiPropertyOptional({ type: Number, example: 1, description: 'Page' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({
    type: Number,
    example: 10,
    description: 'Count of elements on the page',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  pageSize?: number;

  @ApiPropertyOptional({
    type: String,
    isArray: true,
    description: "Filters ID's",
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return [Number(value)];
    }
    return value.map((v: any) => Number(v));
  })
  filters?: number[];

  @ApiPropertyOptional({
    type: Number,
    isArray: true,
    description: "Unit sizes ID's",
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return [Number(value)];
    }
    return value.map((v: any) => Number(v));
  })
  sizes?: number[];

  @ApiPropertyOptional({
    example: [1, 2, 3],
    isArray: true,
    type: Number,
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    return parseFacilityIdQuery(value);
  })
  @IsNumber({}, { each: true })
  facilityIds?: number[];

  @ApiPropertyOptional({ type: String, description: 'Unit name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ type: Number, description: 'Max price' })
  @IsNumber()
  @IsOptional()
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? false : Number(value) * 100
  )
  maxPrice?: number;

  @ApiPropertyOptional({ type: Number, description: 'Max price' })
  @IsNumber()
  @IsOptional()
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? false : Number(value)
  )
  dimensionId?: number;

  @ApiPropertyOptional({ type: Number, description: 'Min price' })
  @IsNumber()
  @IsOptional()
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? false : Number(value) * 100
  )
  minPrice?: number;
}

export class GetAllFilteredUnits {
  @ApiProperty({ type: Number, description: 'Facility Id' })
  @IsNumber()
  @Type(() => Number)
  facilityId!: number;

  @ApiPropertyOptional({ type: Number, description: 'Unit size' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  unitSizeId?: number;

  @ApiPropertyOptional({ type: Number, description: 'Unit size' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  dimensionId?: number;

  @ApiPropertyOptional({ type: Number, isArray: true })
  @IsArray()
  @IsOptional()
  @Type(() => Array)
  filters?: number[];
}

export class GetAllUnitSizesQueryDto {
  @ApiPropertyOptional({ type: Number, example: 1 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({ type: Number, example: 10 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  pageSize?: number;

  @ApiPropertyOptional({
    example: [1, 2, 3],
    isArray: true,
    type: Number,
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    return parseFacilityIdQuery(value);
  })
  @IsNumber({}, { each: true })
  facilityIds?: number[];

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  name?: string;
}

export class FacilityIdQueryDto {
  @ApiPropertyOptional({
    example: [1, 2, 3],
    isArray: true,
    type: Number,
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    return parseFacilityIdQuery(value);
  })
  @IsNumber({}, { each: true })
  facilityIds?: number[];
}
