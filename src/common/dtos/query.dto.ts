import { BadRequestException } from '@nestjs/common';
import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { parseFacilityIdQuery } from '../helpers/parseToNumbers.helper';

export class PageQueryDto {
  @IsOptional()
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @Transform(({ value }: { value: string }) => {
    if (value === undefined || value === null || value === '') return;
    const numVal = Number(value);

    if (Number.isNaN(numVal)) {
      throw new BadRequestException('Wrong page type');
    }

    return numVal;
  })
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @Transform(({ value }: { value: string }) => {
    if (value === undefined || value === null || value === '') return;
    const numVal = Number(value);

    if (Number.isNaN(numVal)) {
      throw new BadRequestException('Wrong page size type');
    }

    return numVal;
  })
  @IsNumber()
  pageSize?: number;
}

export class PeriodQueryDto {
  @ApiPropertyOptional({
    type: String,
    description: 'Start of creation period (ISO date)',
  })
  @IsOptional()
  @Transform(({ value }: { value: string }) =>
    value ? new Date(value) : undefined
  )
  @IsDate({ message: 'start date must be a valid date' })
  startDate?: Date;

  @ApiPropertyOptional({
    type: String,
    description: 'End of creation period (ISO date)',
  })
  @IsOptional()
  @Transform(({ value }: { value: string }) => {
    if (!value) return undefined;
    const date = new Date(value);
    date.setHours(23, 59, 59, 999);

    return date;
  })
  @IsDate({ message: 'end date must be a valid date' })
  endDate?: Date;
}

export class FacilityFilterQueryDto {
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

export class SearchQueryDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  search?: string;
}

export class GetAllQueryDto extends IntersectionType(
  FacilityFilterQueryDto,
  PageQueryDto
) {}

export class GetAllWithNameDto extends IntersectionType(
  FacilityFilterQueryDto,
  PageQueryDto
) {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  name?: string;
}

export class CsvQueryDto {
  @ApiPropertyOptional({
    type: Boolean,
  })
  @IsOptional()
  @Transform(({ value }: { value: string }) => value === 'true')
  @IsBoolean()
  forCsv?: boolean;

  @ApiPropertyOptional({
    type: Boolean,
  })
  @IsOptional()
  @Transform(({ value }: { value: string }) => value === 'true')
  @IsBoolean()
  allPages?: boolean;
}
