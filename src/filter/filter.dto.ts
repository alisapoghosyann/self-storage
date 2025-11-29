import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  IsArray,
} from 'class-validator';
import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
  PartialType,
} from '@nestjs/swagger';
import {
  CompanyIdDto,
  FacilityFilterQueryDto,
  PageQueryDto,
} from '@/common/dtos';
import { Type } from 'class-transformer';

export class GetAllFiltersQueryDto extends IntersectionType(
  PageQueryDto,
  FacilityFilterQueryDto
) {
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  name?: string;
}

export class FilterIdParamDto extends CompanyIdDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @Type(() => Number)
  filterId!: number;
}

export class CreateFilterDto {
  @ApiProperty({ type: Number, isArray: true, example: [1, 2] })
  @IsArray()
  facilityIds!: number[];

  @ApiProperty({ type: String })
  @IsString()
  name!: string;

  @ApiProperty({ type: Boolean })
  @IsBoolean()
  isRequired!: boolean;

  @ApiProperty({ type: Boolean })
  @IsBoolean()
  allowMultipleChoice!: boolean;

  @ApiProperty({
    type: String,
    isArray: true,
    example: ['option 1', 'option 2'],
  })
  @IsArray()
  options!: string[];
}

export class UpdateFilterDto extends PartialType(CreateFilterDto) {}
