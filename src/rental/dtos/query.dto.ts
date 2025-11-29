import { InvoiceStatusEnum } from '@/invoice/entities/invoice.entity';
import {
  FacilityFilterQueryDto,
  PageQueryDto,
  PeriodQueryDto,
  SearchQueryDto,
} from '@/common/dtos';
import { CsvQueryDto, GetAllQueryDto } from '@/common/dtos/query.dto';
import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class GetAllFilteredUnitsQuery extends IntersectionType(
  PageQueryDto,
  FacilityFilterQueryDto
) {
  @ApiPropertyOptional({ type: Number, isArray: true, example: [1] })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    return typeof value === 'string' ? [value] : value;
  })
  @IsString({ each: true })
  filters?: number[];

  @ApiPropertyOptional({ type: Number, isArray: true, example: [1] })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    return typeof value === 'string' ? [value] : value;
  })
  @IsString({ each: true })
  sizes?: number[];

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ type: Number })
  @IsNumber()
  @IsOptional()
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? false : Number(value)
  )
  maxPrice?: number;

  @ApiPropertyOptional({ type: Number })
  @IsNumber()
  @IsOptional()
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? false : Number(value)
  )
  minPrice?: number;
}

export class GetAllRentalsDto extends GetAllQueryDto {
  @ApiPropertyOptional({
    type: Number,
    example: 10,
    description: 'Count of elements on the page',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  tenantId!: number;

  @ApiPropertyOptional({
    type: Boolean,
  })
  @IsOptional()
  @Transform(({ value }: { value: string }) => value === 'true')
  @IsBoolean()
  isDraft?: boolean;
}

export class GetRentalInvoicesQueryDto extends IntersectionType(
  PageQueryDto,
  PeriodQueryDto,
  FacilityFilterQueryDto,
  CsvQueryDto,
  SearchQueryDto
) {
  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(({ value }: { value: string }) => value === 'true')
  @IsBoolean()
  onlyDues?: boolean;

  @ApiPropertyOptional({
    isArray: true,
    enum: InvoiceStatusEnum,
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }: { value: string | string[] }) => {
    return Array.isArray(value) ? value : [value];
  })
  @IsEnum(InvoiceStatusEnum, {
    each: true,
    message: `Invoice status must be one of: ${Object.values(InvoiceStatusEnum).join(', ')}`,
  })
  statuses?: InvoiceStatusEnum[];
}
