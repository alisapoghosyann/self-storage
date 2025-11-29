import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator';

export class CreateUnitDimensionsDto {
  @ApiProperty({
    description: 'Dimension Length',
    example: 20,
  })
  @IsNumber()
  @IsNotEmpty()
  @Min(1)
  x!: number;

  @ApiProperty({
    description: 'Dimension Width',
    example: 30,
  })
  @IsNumber()
  @IsNotEmpty()
  @Min(1)
  y!: number;

  @ApiProperty({
    description: 'Dimension Height',
    example: 10,
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  z?: number;

  @ApiProperty({
    description: 'List of facility IDs associated with the unit',
    type: [Number],
    example: [1, 2],
  })
  @IsArray()
  facilityIds!: number[];
}

export class UpdateUnitDimensionsDto {
  @ApiProperty({
    description: 'Dimension Length',
    example: 20,
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  x?: number;

  @ApiProperty({
    description: 'Dimension Width',
    example: 30,
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  y?: number;

  @ApiProperty({
    description: 'Dimension Height',
    example: 10,
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  z?: number;

  @ApiProperty({
    description: 'List of facility IDs associated with the unit',
    type: [Number],
    example: [1, 2],
  })
  @IsArray()
  facilityIds!: number[];
}
