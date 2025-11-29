import { EmailDto } from '@/auth/auth.dto';
import { FacilityIdsDto, FaciltiyIdDto } from '@/common/dtos';
import {
  AddressDto,
  PhoneNumberDto,
} from '@/personal-information/personal-information.dto';
import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
  PartialType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class CreateBusinessAccountDto {
  @ApiPropertyOptional({ type: String })
  @IsString()
  name!: string;
}

export class CreateTenantDto extends IntersectionType(
  FacilityIdsDto,
  EmailDto
) {
  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @ApiProperty({
    type: Boolean,
    example: false,
  })
  @IsBoolean()
  isBusiness!: boolean;

  @ApiPropertyOptional({
    type: CreateBusinessAccountDto,
    required: false,
  })
  @ValidateIf((o) => o.isBusiness)
  business!: CreateBusinessAccountDto;

  @ApiProperty({
    type: PhoneNumberDto,
    isArray: true,
  })
  @ValidateNested({ each: true })
  @Type(() => PhoneNumberDto)
  phoneNumbers!: PhoneNumberDto[];

  @ApiProperty({
    type: AddressDto,
    isArray: true,
  })
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  addresses!: AddressDto[];
}

export class EditTenantDto extends PartialType(CreateTenantDto) {
  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => Number)
  @IsArray()
  removeAddressIds!: number[];

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => Number)
  @IsArray()
  removePhoneIds?: number[];

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => Number)
  @IsArray()
  removeBusinessNameIds?: number[];
}

export class CheckTenantDto extends IntersectionType(EmailDto, FaciltiyIdDto) {}
