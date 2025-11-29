import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
} from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsArray,
  ValidateNested,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  IsBoolean,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { CurrencyEnum } from '@/company/entities/global_companies.entity';
import { CompanyIdDto } from '@/common';
import { InvoiceItemRelationEnum } from './entities/invoice-item.entity';
import { InvoiceStatusEnum } from './entities/invoice.entity';
import {
  FacilityFilterQueryDto,
  PageQueryDto,
  PeriodQueryDto,
} from '@/common/dtos';
import { CsvQueryDto } from '@/common/dtos/query.dto';

export class CreateInvoiceItemDto {
  @ApiProperty({ example: 150.75, description: 'Amount for the invoice item' })
  @IsNumber()
  invoiceItemAmount!: number;

  @ApiProperty({ enum: InvoiceItemRelationEnum, type: String })
  @IsEnum(InvoiceItemRelationEnum)
  @IsOptional()
  relatedTo?: keyof typeof InvoiceItemRelationEnum;
}

export class CreateInvoiceDto {
  @ApiProperty({ example: 'Rent', description: 'Type/category of the invoice' })
  @IsString()
  type!: string;

  @ApiProperty({
    type: [CreateInvoiceItemDto],
    description: 'Array of invoice items',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  invoiceItems!: CreateInvoiceItemDto[];

  @ApiProperty({ example: 42, description: 'ID of the associated tenant' })
  @IsNumber()
  tenantId!: number;

  @ApiProperty({ enum: CurrencyEnum, type: String })
  @IsEnum(CurrencyEnum)
  currency!: CurrencyEnum;

  @ApiPropertyOptional({ type: Number })
  @IsOptional()
  @IsNumber()
  rentalId?: number;
}

export class InvoiceDto extends CompanyIdDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  invoiceId!: number;
}

export class FacilityInvoiceDto extends InvoiceDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  facilityId!: number;
}

export class GetAllInvoicesDto extends IntersectionType(
  CsvQueryDto,
  PageQueryDto,
  FacilityFilterQueryDto,
  PeriodQueryDto
) {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  name?: string;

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
