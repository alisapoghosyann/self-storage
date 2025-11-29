import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GetAllFacilitiesQueryDto {
  @ApiPropertyOptional({ type: Number, example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({ type: Number, example: 10 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  pageSize?: number;

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ type: Boolean })
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    return typeof value === 'string' ? value === 'true' : false;
  })
  IsAllData?: boolean;
}

export class GetAllUnitSizesQueryDto {
  @ApiPropertyOptional({ type: Number, example: 1 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({ type: Number, example: 10 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  pageSize?: number;

  @ApiPropertyOptional({ type: Number })
  @IsNumber()
  @IsOptional()
  facilityId?: string;

  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  name?: string;
}

export class EmailQueryDto {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsEmail()
  email!: string;
}

export class AddressAutoCompleteQueryDto {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  query!: string;
}
