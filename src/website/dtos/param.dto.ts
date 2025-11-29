import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber } from 'class-validator';

export class CompanyWebsiteDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  websiteId!: number;

  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  companyId!: number;
}

export class FacilityWebsiteDto extends CompanyWebsiteDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  facilityId!: number;
}

export class CompanyIdDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  companyId!: number;
}
