import { IsNumber, IsOptional, IsString, IsArray } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { parseFacilityIdQuery } from '@/common/helpers/parseToNumbers.helper';

export class GetAllPricingQueryDto {
  @ApiPropertyOptional({ type: Number, example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({ type: Number, example: 10 })
  @IsOptional()
  @IsNumber()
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
  period?: string;

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  name?: string;
}

export class GetAllFilteredUnits {
  @ApiPropertyOptional({ type: Number, example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  unitSizeId?: number;

  @ApiPropertyOptional({ type: Number, isArray: true, example: [1] })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  @Transform(({ value }) =>
    Array.isArray(value) ? value.map((val) => Number(val)) : [Number(value)]
  )
  featureIds?: number[];

  @ApiPropertyOptional({ type: Number })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  price?: number;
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
