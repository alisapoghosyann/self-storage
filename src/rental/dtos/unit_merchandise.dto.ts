import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsNumber,
  IsDate,
  ValidateIf,
  IsBoolean,
} from 'class-validator';

export class RentalMerchandise {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @ValidateIf((o) => !o.isForNextStep)
  @Type(() => Number)
  merchandiseId!: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @ValidateIf((o) => !o.isForNextStep)
  @Type(() => Number)
  count!: number;
}

export class CreateRentalMerchandiseDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @Type(() => Number)
  @ValidateIf((o) => !o.isForNextStep)
  rentalId!: number;

  @ApiProperty({ type: Number, example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @ValidateIf((o) => !o.isForNextStep)
  unitId?: number;

  @ApiProperty({ type: Number, example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @ValidateIf((o) => !o.isForNextStep)
  packageTypeId?: number;

  @ApiProperty({ type: Date, example: new Date() })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  @ValidateIf((o) => !o.isForNextStep)
  moveInDate?: Date;

  @ApiPropertyOptional({
    type: () => [RentalMerchandise],
  })
  @IsOptional()
  @Type(() => RentalMerchandise)
  @ValidateIf((o) => !o.isForNextStep)
  merchandises?: RentalMerchandise[];

  @ApiPropertyOptional({
    type: Boolean,
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  isForNextStep?: boolean;
}

export class GetUnitPriceUntilMonthDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @Type(() => Number)
  rentalId!: number;

  @ApiProperty({ type: Date, example: new Date() })
  @IsDate()
  @Type(() => Date)
  @ValidateIf((o) => !o.isForNextStep)
  moveInDate!: Date;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Type(() => Number)
  packageTypeId!: number;
}
