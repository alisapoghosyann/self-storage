import { IsNumber, IsOptional, IsString, IsArray } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { parseFacilityIdQuery } from '@/common';

export class GetAllCouponsQuery {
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

  @ApiPropertyOptional({ type: String, description: 'Fee name' })
  @IsString()
  @IsOptional()
  name?: string;
}

export class FacilityIdsQueryDto {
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
