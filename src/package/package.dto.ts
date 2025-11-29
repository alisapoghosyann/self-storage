import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { CompanyIdDto } from '@/common';
import { BadRequestException } from '@nestjs/common';

export class PackageIdDto extends CompanyIdDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  packageId!: number;
}

export class CreatePackageTypeDto {
  @ApiProperty({
    description: 'Name of the package type',
    example: 'Unit A',
  })
  @IsString()
  name!: string;

  @ApiProperty({
    description: 'The example unit Id',
    example: 1,
  })
  @Type(() => Number)
  @IsNumber()
  exampleUnitId!: number;

  @ApiProperty({
    description: 'Price of the package type',
    example: 12.34,
  })
  @Transform(({ value }) => {
    if (Number.isNaN(Number(value))) {
      throw new BadRequestException('Price must be a number');
    }

    return Math.floor(Number(value) * 100);
  })
  @IsNumber()
  price!: number;

  @ApiProperty({
    description: 'The unit Ids',
    example: [1],
  })
  @IsArray()
  @Transform(({ value }) => {
    const data = Array.isArray(value)
      ? value.map((unitId) => Number(unitId))
      : Array.isArray(JSON.parse(value))
        ? JSON.parse(value).map((unitId: string) => Number(unitId))
        : undefined;

    return data;
  })
  units!: number[];

  @ApiProperty({
    description: 'The features Ids',
    example: [1, 2, 3],
  })
  @IsArray()
  @Transform(({ value }) => {
    const data = Array.isArray(value)
      ? value.map((unitId) => Number(unitId))
      : Array.isArray(JSON.parse(value))
        ? JSON.parse(value).map((unitId: string) => Number(unitId))
        : undefined;

    return data;
  })
  features!: number[];
}

export class CreatePackageDto {
  @ApiProperty({
    description: 'Name of the package',
    example: 'Unit A',
  })
  @Transform(({ value }) =>
    value === null || value === undefined ? undefined : value
  )
  @IsString()
  name!: string;

  @ApiProperty({
    description: 'Unit Dimension Id',
    type: Number,
    example: 1,
  })
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? undefined : Number(value)
  )
  @IsNumber()
  unitDimensionId!: number;

  @ApiProperty({
    description: 'Facility Id',
    type: Number,
    example: 1,
  })
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? undefined : Number(value)
  )
  @IsNumber()
  facilityId!: number;

  @ApiProperty({
    description: 'Unit package Types',
    type: [CreatePackageTypeDto],
    example: [
      {
        name: 'First Type',
        exampleUnitId: 4,
        price: '100',
        units: [3],
        features: [1, 2, 3],
      },
      {
        name: 'Second Type',
        exampleUnitId: 3,
        price: '100',
        units: [3],
        features: [1, 2, 3],
      },
    ],
  })
  @IsArray()
  @Transform(({ value }) => {
    let arrayData;

    try {
      arrayData = JSON.parse(value);
    } catch (error) {
      console.error(error);
      arrayData = JSON.parse(`[${value}]`);
    }

    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(CreatePackageTypeDto, JSON.parse(data))
        : plainToInstance(CreatePackageTypeDto, data)
    );

    return value;
  })
  @ValidateNested({ each: true })
  @Type(() => CreatePackageTypeDto)
  types!: CreatePackageTypeDto[];

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Profile picture of the user',
  })
  @IsOptional()
  packageImage?: Express.Multer.File;
}

export class UpdatePackageTypeDto extends PartialType(CreatePackageTypeDto) {
  @ApiPropertyOptional({
    description: 'Package Type Id',
    type: Number,
    example: 1,
  })
  @Transform(({ value }) =>
    value === null || value === undefined
      ? undefined
      : Number.isNaN(Number(value))
        ? undefined
        : Number(value)
  )
  @IsOptional()
  @IsNumber()
  packageTypeId?: number;
}

export class UpdatePackageDto extends PartialType(
  OmitType(CreatePackageDto, ['types'] as const)
) {
  @ApiProperty({
    description: 'Unit package Types',
    type: UpdatePackageTypeDto,
    isArray: true,

    example: [
      {
        packageTypeId: 1,
        name: 'Unit A',
        exampleUnitId: 4,
        price: 100,
        units: [3],
        features: [1, 2, 3],
      },
      {
        packageTypeId: 2,
        name: 'Unit B',
        exampleUnitId: 3,
        price: 100,
        units: [3],
        features: [1, 2, 3],
      },
    ],
  })
  @Transform(({ value }) => {
    let arrayData;
    try {
      arrayData = JSON.parse(value);
    } catch (error) {
      console.error(error);
      arrayData = JSON.parse(`[${value}]`);
    }
    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(UpdatePackageTypeDto, JSON.parse(data))
        : plainToInstance(UpdatePackageTypeDto, data)
    );

    return value;
  })
  @ValidateNested({ each: true })
  @Type(() => UpdatePackageTypeDto)
  @IsArray()
  types!: UpdatePackageTypeDto[];
}
