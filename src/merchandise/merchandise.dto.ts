import { CompanyIdDto } from '@/common';
import { ApiProperty, IntersectionType, PartialType } from '@nestjs/swagger';
import { plainToInstance, Transform, Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class MerchandiseIdDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  merchandiseId!: number;
}

export class MerchandiseCompanyIdDto extends IntersectionType(
  MerchandiseIdDto,
  CompanyIdDto
) {}

export class MerchandiseFacilityDataDto {
  @ApiProperty({ type: Number, required: true, example: 1 })
  @IsNumber()
  @Type(() => Number)
  facilityId!: number;

  @ApiProperty({
    type: String,
    required: true,
    example: '70.14',
  })
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? false : Number(value)
  )
  price!: string;

  @ApiProperty({ type: Number, required: true, example: 80 })
  @IsNumber()
  @Type(() => Number)
  inventory!: number;
}

export class CreateMerchandiseDto {
  @ApiProperty({
    type: MerchandiseFacilityDataDto,
    isArray: true,
  })
  @IsArray()
  @Transform(({ value }) => {
    let arrayData;
    if (value[0] !== '[') {
      arrayData = JSON.parse(`[${value}]`);
    } else {
      arrayData = JSON.parse(value);
    }

    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(MerchandiseFacilityDataDto, JSON.parse(data))
        : plainToInstance(MerchandiseFacilityDataDto, data)
    );

    return value;
  })
  facilityData!: MerchandiseFacilityDataDto[];

  @ApiProperty({ type: String, required: true, example: 'Example Merchandise' })
  @IsString()
  @Type(() => String)
  name!: string;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Merchandise logo image',
  })
  merchandiseImage!: Express.Multer.File;
}

export class UpdateMerchandiseDto extends PartialType(CreateMerchandiseDto) {}
