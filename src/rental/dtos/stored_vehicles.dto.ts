import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsArray,
  IsString,
  IsBoolean,
  ValidateIf,
  IsDate,
} from 'class-validator';

export class StoredVehiclesDTO {
  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @ValidateIf((o) => !o.isForNextStep)
  @IsNumber()
  id?: number;

  @ApiProperty({ example: 'Toyota', required: false })
  @IsOptional()
  @ValidateIf((o) => !o.isForNextStep)
  @IsString()
  make?: string;

  @ApiProperty({ example: 'Camry', required: false })
  @IsOptional()
  @ValidateIf((o) => !o.isForNextStep)
  @IsString()
  model?: string;

  @ApiProperty({ example: '1HGCM82633A123456', required: false })
  @IsOptional()
  @ValidateIf((o) => !o.isForNextStep)
  @IsString()
  vin?: string;

  @ApiProperty({ example: 'ABC1234', required: false })
  @IsOptional()
  @ValidateIf((o) => !o.isForNextStep)
  @IsString()
  licensePlateNumber?: string;

  @ApiProperty({ example: 'CA', required: false })
  @IsOptional()
  @ValidateIf((o) => !o.isForNextStep)
  @IsString()
  licenseState?: string;

  @ApiProperty({ example: 'Some description', required: false })
  @IsOptional()
  @ValidateIf((o) => !o.isForNextStep)
  @IsString()
  description?: string;
}

export class CreateRentalVehiclesDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @Type(() => Number)
  rentalId!: number;

  @ApiProperty({ example: ['Lien Holder 1', 'Lien Holder 2'], required: false })
  @IsOptional()
  @IsArray()
  @ValidateIf((o) => !o.isForNextStep)
  @IsString({ each: true })
  lienHolders?: string[];

  @ApiProperty({
    type: () => StoredVehiclesDTO,
    isArray: true,
    required: false,
    example: [
      {
        id: 1,
        make: 'Toyota',
        model: 'Corolla',
        vin: '1HGCM82633A123456',
        licensePlateNumber: 'XYZ9876',
        licenseState: 'NY',
        description: 'Black sedan',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateIf((o) => !o.isForNextStep)
  @Type(() => StoredVehiclesDTO)
  storedVehicles?: StoredVehiclesDTO[];

  @ApiProperty({
    type: Boolean,
    required: false,
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  isForNextStep?: boolean;
}

export class CreateRentalInsurance {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @Type(() => Number)
  rentalId!: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  insuranceTierId?: number;

  @ApiProperty({ example: 'external', required: true })
  @IsString()
  @Type(() => String)
  insuranceTierType!: string;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  isForNextStep?: boolean;
}
