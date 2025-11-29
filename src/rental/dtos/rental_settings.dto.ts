import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsArray } from 'class-validator';

export enum BillingCycleEnum {
  firstOfMonth = 'firstOfMonth',
  anniversary = 'anniversary',
}

export class CreateRentalSettingsDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  lastFeeId!: number;

  @ApiProperty({ type: Number })
  @IsNumber()
  invoiceTiming!: number;

  @ApiProperty({ type: Number })
  @IsNumber()
  lateFeeTiming!: number;

  @ApiProperty({ type: Number, isArray: true })
  @IsArray()
  facilityIds!: number[];

  @ApiProperty({ type: Number, isArray: true })
  @IsArray()
  feeIds!: number[];

  @ApiProperty({ type: String, enum: BillingCycleEnum })
  @IsEnum(BillingCycleEnum)
  billing_cycle!: BillingCycleEnum;
}

export class EditRentalSettingsDto extends PartialType(
  CreateRentalSettingsDto
) {}
