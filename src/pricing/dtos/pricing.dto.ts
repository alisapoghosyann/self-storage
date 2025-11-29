import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsString,
  IsArray,
  IsNumber,
  ValidateIf,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { IsValidPricingItems } from '../validators/type.validator';

export enum PricingPeriodEnum {
  Monthly = 'monthly',
  Annual = 'annual',
}

export enum PricingPlatformEnum {
  Web = 'web',
  Store = 'store',
}

export class CreatePricingItemDto {
  @ApiProperty({
    description: 'Price of the pricing item',
    example: '300',
  })
  @IsNumber()
  @Type(() => Number)
  price!: number;

  @ApiProperty({
    description: 'Currency of the pricing item',
    example: 'USD',
  })
  @IsString()
  currency!: string;

  @ApiProperty({
    description: 'Period of the pricing item',
    example: 'Monthly',
  })
  @IsEnum(PricingPeriodEnum)
  pricingPeriod!: string;

  @ApiProperty({
    description: 'Platform of the pricing item',
    example: 'Web',
  })
  @IsEnum(PricingPlatformEnum)
  pricingPlatform!: PricingPlatformEnum;
}

export class UpdatePricingItemDto {
  @ApiPropertyOptional({
    description: 'Id of the pricing item',
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  id?: number;

  @ApiProperty({
    description: 'Price of the pricing item',
    example: '300',
  })
  @ValidateIf((o) => o.id)
  @IsNumber()
  @Type(() => Number)
  price!: number;

  @ApiProperty({
    description: 'Currency of the pricing item',
    example: 'USD',
  })
  @ValidateIf((o) => o.id)
  @IsString()
  currency!: string;

  @ApiProperty({
    description: 'Period of the pricing item',
    example: 'Monthly',
  })
  @ValidateIf((o) => o.id)
  @IsEnum(PricingPeriodEnum)
  pricingPeriod!: string;

  @ApiProperty({
    description: 'Platform of the pricing item',
    example: 'Web',
  })
  @ValidateIf((o) => o.id)
  @IsEnum(PricingPlatformEnum)
  pricingPlatform!: PricingPlatformEnum;
}

export class CreatePricingDto {
  @ApiProperty({
    description: 'Facility IDs',
    example: [1],
  })
  @IsArray()
  facilityIds!: number[];

  @ApiProperty({
    description: 'Name of the pricing group',
    example: 'Unit A',
  })
  @IsString()
  name!: string;

  @ApiProperty({
    description: 'Basic price for pricing group',
    example: 55,
  })
  @IsNumber()
  basePrice!: number;

  @ApiProperty({
    description: 'Pricing items',
    type: [CreatePricingItemDto],
  })
  @IsArray()
  @IsValidPricingItems()
  pricingItems!: CreatePricingItemDto[];
}

export class UpdatePricingDto {
  @ApiProperty({
    description: 'Facility IDs',
    example: [1],
  })
  @IsArray()
  facilityIds?: number[];

  @ApiProperty({
    description: 'Name of the pricing group',
    example: 'Unit A',
  })
  @IsString()
  name?: string;

  @ApiProperty({
    description: 'Basic price for pricing group',
    example: 55,
  })
  @IsNumber()
  basePrice?: number;

  @ApiProperty({
    description: 'Pricing items',
    type: [UpdatePricingItemDto],
  })
  @IsArray()
  @IsValidPricingItems()
  pricingItems?: UpdatePricingItemDto[];
}
