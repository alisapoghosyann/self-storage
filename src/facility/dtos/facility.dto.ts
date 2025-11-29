import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class GetFacilityDto {
  @ApiProperty({ type: String, required: true, example: 'Crimson' })
  @IsString()
  name!: string;
}

export class PhoneNumberDto {
  @ApiProperty({ type: String, required: true, example: '9183197865' })
  @IsOptional()
  @IsString()
  phoneNumber!: string;

  @ApiProperty({ type: String, required: false, example: '12341' })
  @IsOptional()
  @IsString()
  extension?: string;

  @ApiProperty({ type: Boolean, required: true, example: true })
  @IsOptional()
  @IsBoolean()
  SMSCapable!: boolean;

  @ApiProperty({ type: String, required: true, example: '+1' })
  @IsOptional()
  @IsString()
  phoneCountryCode!: string;

  @ApiProperty({ type: Boolean, required: false, example: false })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class AddressDto {
  @ApiProperty({ type: String, required: true, example: 'USA' })
  @IsString()
  country!: string;

  @ApiProperty({ type: String, required: true, example: 'California' })
  @IsString()
  state!: string;

  @ApiProperty({ type: String, required: true, example: 'Los Angeles' })
  @IsString()
  city!: string;

  @ApiProperty({ type: String, required: true, example: '1234 Elm Street' })
  @IsString()
  streetAddress!: string;

  @ApiProperty({ type: String, required: true, example: '90001' })
  @IsString()
  postalCode!: string;
}

export class SocialDto {
  @ApiProperty({ type: String, required: true, example: 'Facebook' })
  @IsString()
  name!: string;

  @ApiProperty({
    type: String,
    required: true,
    example: 'https://facebook.com/facilitypage',
  })
  @IsString()
  url!: string;
}

export class HoursDto {
  @ApiProperty({ type: String, required: true, example: 'MON' })
  @IsString()
  weekday!: string;

  @ApiProperty({ type: String, required: true, example: '18:00' })
  @IsString()
  to!: string;

  @ApiProperty({ type: String, required: true, example: '09:00' })
  @IsString()
  from!: string;
}

export class InitiateFacilityDto {
  @ApiProperty({
    type: String,
    required: true,
    example: 'Green Valley Sports Complex',
  })
  @IsString()
  name!: string;

  @ApiProperty({
    type: AddressDto,
  })
  @Transform(({ value }) => {
    const data = JSON.parse(value);
    return plainToInstance(AddressDto, data);
  })
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  @IsOptional()
  address!: AddressDto;

  @ApiProperty({
    type: SocialDto,
    isArray: true,
  })
  @Transform(({ value }) => {
    const arrayData = JSON.parse(value);
    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(SocialDto, JSON.parse(data))
        : plainToInstance(SocialDto, data)
    );

    return value;
  })
  @ValidateNested({ each: true })
  @IsOptional()
  social!: SocialDto[];

  @ApiProperty({
    type: PhoneNumberDto,
    isArray: true,
    required: true,
  })
  @Transform(({ value }) => {
    const arrayData = JSON.parse(value);
    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(PhoneNumberDto, JSON.parse(data))
        : plainToInstance(PhoneNumberDto, data)
    );

    return value;
  })
  @ValidateNested({ each: true })
  phoneNumbers!: PhoneNumberDto[];

  @ApiProperty({
    type: HoursDto,
    isArray: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    const arrayData = JSON.parse(value);
    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(HoursDto, JSON.parse(data))
        : plainToInstance(HoursDto, data)
    );

    return value;
  })
  @ValidateNested({ each: true })
  hours!: HoursDto[];

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Landing page image of the facility',
    required: false,
  })
  @IsOptional()
  websiteLogo?: Express.Multer.File;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    required: false,
    description: 'Facility logo image',
  })
  @IsOptional()
  facilityLogo?: Express.Multer.File;
}

export class UpdateFacilityDto {
  @ApiProperty({
    type: String,
    required: false,
    example: 'Updated Facility Name',
  })
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    type: AddressDto,
  })
  @Transform(({ value }) => {
    const data = JSON.parse(value);
    return plainToInstance(AddressDto, data);
  })
  @IsOptional()
  address?: AddressDto;

  @ApiProperty({
    type: SocialDto,
    isArray: true,
    required: false,
  })
  @Transform(({ value }) => {
    const arrayData = JSON.parse(value);
    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(SocialDto, JSON.parse(data))
        : plainToInstance(SocialDto, data)
    );

    return value;
  })
  @IsOptional()
  social?: SocialDto[];

  @ApiPropertyOptional({
    type: PhoneNumberDto,
    isArray: true,
  })
  @Transform(({ value }) => {
    const arrayData = JSON.parse(value);
    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(PhoneNumberDto, JSON.parse(data))
        : plainToInstance(PhoneNumberDto, data)
    );

    return value;
  })
  @IsOptional()
  phoneNumbers?: PhoneNumberDto[];

  @ApiPropertyOptional({
    type: HoursDto,
    isArray: true,
  })
  @Transform(({ value }) => {
    const arrayData = JSON.parse(value);
    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(HoursDto, JSON.parse(data))
        : plainToInstance(HoursDto, data)
    );

    return value;
  })
  @IsOptional()
  hours?: HoursDto[];

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Landing page image of the facility',
  })
  @IsOptional()
  websiteLogo?: Express.Multer.File;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Facility logo image',
  })
  @IsOptional()
  facilityLogo?: Express.Multer.File;
}
