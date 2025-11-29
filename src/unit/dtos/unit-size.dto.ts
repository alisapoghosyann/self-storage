import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, IsArray } from 'class-validator';

export class CreateUnitSizeDto {
  @ApiProperty({ type: String, required: true })
  @IsString()
  name!: string;

  @ApiProperty({ type: Number, required: true })
  @IsNumber()
  min_size_sqft!: number;

  @ApiProperty({ type: Number, required: true })
  @IsNumber()
  max_size_sqft!: number;

  @ApiProperty({ type: Array, required: true })
  @IsArray()
  facilityIds!: number[];
}

export class UpdateUnitSizeDto {
  @ApiProperty({ type: String, required: false })
  @IsString()
  name?: string;

  @ApiProperty({ type: Number, required: false })
  @IsNumber()
  min_size_sqft?: number;

  @ApiProperty({ type: Number, required: false })
  @IsNumber()
  max_size_sqft?: number;

  @ApiProperty({ type: Array, required: true })
  @IsArray()
  facilityIds!: number[];
}
