import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNumber,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { RentalStatusEnum } from '../entities/rental.entity';
import { InvoiceItemRelationEnum } from '@/invoice/entities/invoice-item.entity';

class RefundMultiInvoiceItem {
  @ApiProperty({
    type: Number,
  })
  @Type(() => Number)
  @IsNumber()
  id!: number;

  @ApiProperty({ type: Number })
  @Type(() => Number)
  @IsNumber()
  amount!: number;
}

export class CancelRentalActionDto {
  @ApiPropertyOptional({ type: [RefundMultiInvoiceItem] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RefundMultiInvoiceItem)
  [InvoiceItemRelationEnum.merchandises]?: RefundMultiInvoiceItem[];

  @ApiPropertyOptional({ type: [RefundMultiInvoiceItem] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RefundMultiInvoiceItem)
  [InvoiceItemRelationEnum.insurance]?: RefundMultiInvoiceItem[];

  @ApiPropertyOptional({ type: [RefundMultiInvoiceItem] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RefundMultiInvoiceItem)
  [InvoiceItemRelationEnum.fees]?: RefundMultiInvoiceItem[];

  @ApiPropertyOptional({ type: Number, example: 100 })
  @IsOptional()
  @IsNumber()
  [InvoiceItemRelationEnum.taxes]?: number;

  @ApiPropertyOptional({ type: Number, example: 300 })
  @IsOptional()
  @IsNumber()
  [InvoiceItemRelationEnum.rental]?: number;
}

export class ChangeRentalStatusDto {
  @ApiProperty({ example: 'completed', enum: RentalStatusEnum })
  @IsEnum(RentalStatusEnum)
  @IsNotEmpty()
  status!: RentalStatusEnum;
}

export class ChangeMoveInDateDto {
  @ApiProperty({ example: new Date(), required: true })
  @IsDate()
  @Type(() => Date)
  moveInDate!: Date;
}

export class ChangeMoveOutDateDto {
  @ApiProperty({ example: new Date(), required: true })
  @IsDate()
  @Type(() => Date)
  moveOutDate!: Date;
}

export class ChangeUnitSelectionDto {
  @ApiProperty({ example: 1, required: true })
  @IsNumber()
  @Type(() => Number)
  storageUnitId!: number;

  @ApiProperty({ example: 1, required: true })
  @IsNumber()
  @Type(() => Number)
  packageTypeId!: number;
}
