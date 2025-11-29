import { CompanyIdDto } from '@/common';
import { BadRequestException } from '@nestjs/common';
import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
  PartialType,
} from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { FeeCategoryEnum } from './entities/fee.entity';

export class FeeIdDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  feeId!: number;
}

export class FeeCompanyIdDto extends IntersectionType(FeeIdDto, CompanyIdDto) {}

export class CreateFeeDto {
  @ApiProperty({ type: String, example: 'Administration' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({ type: String, example: 'This fee is for ...' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ type: String })
  @Transform(({ value }) => {
    if (Number.isNaN(Number(value))) {
      throw new BadRequestException('Amount type is incorrect');
    }

    return Number((value * 100).toFixed(2));
  })
  @IsNumber()
  amount!: number;

  @ApiProperty({ type: String, enum: FeeCategoryEnum })
  @IsEnum(FeeCategoryEnum)
  category!: FeeCategoryEnum;

  @ApiProperty({ type: Number, isArray: true, example: [1, 2] })
  @IsArray()
  facilityIds!: number[];
}

export class EditFeeDto extends PartialType(CreateFeeDto) {}
