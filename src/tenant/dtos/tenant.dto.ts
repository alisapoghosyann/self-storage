import {
  AddressDto,
  PhoneNumberDto,
} from '@/personal-information/personal-information.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsString,
  IsEmail,
  IsOptional,
  ValidateNested,
  IsNumber,
  IsBoolean,
  IsNotEmpty,
  IsArray,
  ValidateIf,
} from 'class-validator';

export class BusinessAccountDto {
  @ApiPropertyOptional({ type: Number })
  @IsNumber()
  @IsOptional()
  businessNameId?: number;

  @ApiPropertyOptional({ type: String })
  @IsString()
  name!: string;
}

export class Contacts {
  @ApiPropertyOptional({
    type: String,
    example: 'example@gmail.com',
    required: false,
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ type: String, example: 'John' })
  @IsString()
  @ValidateIf((o) => o.isForNextStep)
  firstName?: string;

  @ApiProperty({ type: String, example: 'Doe' })
  @IsString()
  @ValidateIf((o) => o.isForNextStep)
  lastName?: string;

  @ApiPropertyOptional({
    type: PhoneNumberDto,
    isArray: true,
    required: false,
  })
  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => PhoneNumberDto)
  phoneNumbers?: PhoneNumberDto[];

  @ApiPropertyOptional({
    type: AddressDto,
    isArray: true,
    required: false,
  })
  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => AddressDto)
  addresses?: AddressDto[];

  @ApiProperty({
    type: Boolean,
    required: true,
    example: false,
  })
  @IsBoolean()
  allowAccess!: boolean;

  @ApiProperty()
  @IsString()
  @ValidateIf((o) => o.isForNextStep)
  note?: string;

  @ApiProperty()
  @IsString()
  @ValidateIf((o) => o.isForNextStep)
  accessCode?: string;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  isForNextStep?: boolean;
}

export class EmailDto {
  @ApiProperty({ type: String, required: true })
  @IsEmail()
  @IsNotEmpty()
  email!: string;
}

export class EditOrCreateTenantDto {
  @ApiProperty({ type: String })
  @IsEmail()
  email!: string;

  @ApiProperty({ type: String })
  @ValidateIf((o) => o.isForNextStep)
  @IsString()
  firstName!: string;

  @ApiProperty({ type: String })
  @ValidateIf((o) => o.isForNextStep)
  @IsString()
  lastName!: string;

  @ApiProperty({ type: String })
  // @ValidateIf((o) => o.isForNextStep)
  @IsOptional()
  @IsString()
  password?: string;

  @ApiProperty({ type: String })
  // @ValidateIf((o) => o.isForNextStep)
  @IsString()
  @IsOptional()
  passwordConfirm?: string;

  @ApiProperty({
    type: PhoneNumberDto,
    isArray: true,
    required: false,
  })
  @ValidateNested({ each: true })
  @Type(() => PhoneNumberDto)
  @ValidateIf((o) => o.isForNextStep)
  phoneNumbers?: PhoneNumberDto[];

  @ApiProperty({
    type: AddressDto,
    isArray: true,
    required: false,
  })
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  @ValidateIf((o) => o.isForNextStep)
  addresses?: AddressDto[];

  @ApiProperty({
    type: Boolean,
    required: true,
    example: false,
  })
  @IsBoolean()
  isBusiness!: boolean;

  @ApiProperty({
    type: BusinessAccountDto,
    required: false,
  })
  @ValidateIf((o) => o.isForNextStep)
  business!: BusinessAccountDto;

  @ApiProperty({ type: Number, example: 1 })
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? undefined : Number(value)
  )
  @IsNumber()
  facilityId!: number;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  isForNextStep?: boolean;
}

export class CreateTenantDto {
  @ApiProperty({ type: String, example: 'test@test.com' })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ type: String, example: 'firstname' })
  @ValidateIf((o) => o.isForNextStep)
  @IsString()
  firstName!: string;

  @ApiPropertyOptional({ type: String, example: 'lastName' })
  @ValidateIf((o) => o.isForNextStep)
  @IsString()
  lastName!: string;

  @ApiPropertyOptional({
    type: PhoneNumberDto,
    isArray: true,
  })
  @ValidateNested({ each: true })
  @Type(() => PhoneNumberDto)
  @ValidateIf((o) => o.isForNextStep)
  phoneNumbers?: PhoneNumberDto[];

  @ApiPropertyOptional({
    type: AddressDto,
    isArray: true,
  })
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  @ValidateIf((o) => o.isForNextStep)
  addresses?: AddressDto[];

  @ApiProperty({
    type: Boolean,
    example: false,
  })
  @IsBoolean()
  isBusiness!: boolean;

  @ApiPropertyOptional({
    type: BusinessAccountDto,
  })
  @ValidateIf((o) => o.isForNextStep)
  business!: BusinessAccountDto;

  @ApiProperty({ type: Number, example: 1 })
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? undefined : Number(value)
  )
  @IsNumber()
  facilityId!: number;

  @ApiPropertyOptional({
    type: Boolean,
    example: false,
    description: 'Required if isFromTenant:false',
  })
  @IsBoolean()
  @IsOptional()
  isForNextStep?: boolean;
}

export class EditOrCreateTenantContactDto {
  @ApiProperty({
    required: true,
    type: Contacts,
    isArray: true,
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Contacts)
  contacts!: Contacts[];
}

export class ForgotTenantPasswordDto {
  @ApiProperty({ type: String })
  @IsEmail()
  email!: string;

  @ApiProperty({ type: Number, example: 1 })
  @Transform(({ value }) =>
    Number.isNaN(Number(value)) ? undefined : Number(value)
  )
  @IsNumber()
  facilityId!: number;
}

export class VerifyOtpDto extends ForgotTenantPasswordDto {
  @ApiProperty({ type: Number, required: true })
  @IsNumber()
  otp!: number;
}

export class ChangeTenantPassword extends ForgotTenantPasswordDto {
  @ApiProperty({ type: String, required: true })
  @IsString()
  password!: string;
}
