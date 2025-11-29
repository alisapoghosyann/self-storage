import { ApiProperty, IntersectionType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber } from 'class-validator';

export class CompanyIdDto {
  @ApiProperty({ example: 1, type: Number })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  companyId!: number;
}

export class FaciltiyIdDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  facilityId!: number;
}

export class CompanyAndFacilityIdDto extends IntersectionType(
  CompanyIdDto,
  FaciltiyIdDto
) {}
