import {
  IsNumber,
  IsOptional,
  IsString,
  IsArray,
  isArray,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BadRequestException } from '@nestjs/common';
import { parseFacilityIdQuery } from '@/common';

export class GetAllTaxesQuery {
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

  @ApiPropertyOptional({ type: String, description: 'Tax name' })
  @IsString()
  @IsOptional()
  name?: string;
}

export class FacilityIdsQueryDto {
  @ApiProperty({ type: String, isArray: true })
  @IsArray()
  @Transform(({ value }) => {
    const data = typeof value === 'string' ? [value] : value;
    const filtered = data.map((fid: string) => {
      const numberVal = Number(fid);
      if (Number.isNaN(numberVal)) {
        throw new BadRequestException('Facility id need to be number');
      }
      return numberVal;
    });

    return filtered;
  })
  facilityIds!: number[];
}
