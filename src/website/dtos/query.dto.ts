import { IsNumber, IsOptional, IsString, IsArray } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { parseFacilityIdQuery } from '@/common';

export class GetAllWebsitesDto {
  @ApiPropertyOptional({ example: 1, type: Number })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({ example: 10, type: Number })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  pageSize?: number;

  @ApiPropertyOptional({
    example: [1, 2, 3],
    isArray: true,
    type: Number,
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    return parseFacilityIdQuery(value);
  })
  @IsNumber({}, { each: true })
  facilityIds?: number[];

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  name?: string;
}

export class CompanyWebsiteDeploy {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  name!: string;
}
