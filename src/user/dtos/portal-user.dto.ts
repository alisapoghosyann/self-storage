import { FacilityPermissionsDto } from '@/permission/permission.dto';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsString,
  IsEmail,
  IsOptional,
  Matches,
  MaxLength,
  IsArray,
  ValidateNested,
  IsEnum,
  IsBoolean,
  IsNumber,
} from 'class-validator';
import { UsersStatusEnum } from '../entities/global_companies_portal_users.entity';

export class PhoneDto {
  @ApiProperty({ type: String, required: true, example: '1' })
  @IsNumber()
  phoneCountryCode!: string;

  @ApiProperty({ type: String, required: true, example: '91111111' })
  @IsNumber()
  phoneNumber!: string;

  @ApiProperty({ type: String, required: true, example: '1' })
  @IsNumber()
  extension!: string;

  @ApiProperty({ type: Boolean, required: true, example: true })
  @IsBoolean()
  SMSCapable!: boolean;
}

export class InitiatePortalUserDto {
  @ApiProperty({ type: Number, required: true, example: 1 })
  @IsNumber()
  companyId!: number;

  @ApiProperty({ type: String, required: true, example: 'UserName' })
  @IsString()
  @MaxLength(50, { message: 'firstName must not exceed 50 characters.' })
  firstName!: string;

  @ApiProperty({ type: String, required: false, example: 'LastName' })
  @IsString()
  @IsOptional()
  @MaxLength(50, { message: 'firstName must not exceed 50 characters.' })
  lastName?: string;

  @ApiProperty({ type: String, required: true, example: 'test@test.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ type: String, required: true, example: 'Developer' })
  @IsString()
  @Matches(/^[A-Za-z\s-]+$/, {
    message: 'jobTitle must contain only alphabetic characters and spaces.',
  })
  @MaxLength(100, { message: 'jobTitle must not exceed 100 characters.' })
  jobTitle!: string;

  @ApiProperty({ type: PhoneDto, required: true, isArray: true })
  @IsArray()
  phone!: PhoneDto[];

  @ApiProperty({
    description: 'Array of permissions for the facility',
    isArray: true,
    type: FacilityPermissionsDto,
    required: true,
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FacilityPermissionsDto)
  permissions!: FacilityPermissionsDto[];
}

export class ChangePortalUserDto {
  @ApiPropertyOptional({
    type: String,
    description: 'First name of the user',
    example: 'FirstName',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) =>
    value === null || value === undefined ? undefined : value
  )
  @MaxLength(50, { message: 'First name must not exceed 50 characters.' })
  firstName?: string;

  @ApiPropertyOptional({
    type: String,
    example: 'LastName',
    description: 'Last name of the user',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) =>
    value === null || value === undefined ? undefined : value
  )
  @MaxLength(50, { message: 'Last name must not exceed 50 characters.' })
  lastName?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'email',
    description: 'Email address of the user(From Admin Only)',
    example: 'test@test.com',
  })
  @IsEmail({}, { message: 'Invalid email address.' })
  @IsOptional()
  @Transform(({ value }) =>
    value === null || value === undefined ? undefined : value
  )
  email?: string;

  @ApiPropertyOptional({
    type: String,
    description: 'Job title of the user',
    example: 'Developer',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) =>
    value === null || value === undefined ? undefined : value
  )
  @Matches(/^[A-Za-z\s-]+$/, {
    message: 'Job title must contain only alphabetic characters and spaces.',
  })
  @MaxLength(100, { message: 'Job title must not exceed 100 characters.' })
  jobTitle?: string;

  @ApiPropertyOptional({
    description: 'Array of permissions for the facility',
    type: FacilityPermissionsDto,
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
        ? plainToInstance(FacilityPermissionsDto, JSON.parse(data))
        : plainToInstance(FacilityPermissionsDto, data)
    );

    return value;
  })
  @IsOptional()
  @ValidateNested({ each: true })
  permissions?: FacilityPermissionsDto[];

  @ApiProperty({
    type: PhoneDto,
    isArray: true,
  })
  @Transform(({ value }) => {
    let arrayData;
    if (value[0] !== '[') {
      arrayData = JSON.parse(`[${value}]`);
    } else {
      arrayData = JSON.parse(value);
    }

    value = arrayData.map((data: any) =>
      typeof data === 'string'
        ? plainToInstance(PhoneDto, JSON.parse(data))
        : plainToInstance(PhoneDto, data)
    );

    return value;
  })
  @IsArray()
  @ValidateNested({ each: true })
  phone!: PhoneDto[];

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Profile picture of the user',
  })
  @IsOptional()
  image?: Express.Multer.File;
}

export class PartialInitiatePortalUserDto extends PartialType(
  InitiatePortalUserDto
) {
  @ApiProperty({ required: true })
  @IsEmail()
  email!: string;
}

export class ToggleUserStatusDto {
  @ApiProperty({
    type: String,
    enum: UsersStatusEnum,
    description: 'The status of the user',
  })
  @IsEnum(UsersStatusEnum, {
    message: 'Invalid status type provided',
  })
  status!: UsersStatusEnum;
}

export class ChangeCompanyAdminDto {
  @ApiPropertyOptional({
    description: 'Array of facility permissions',
    isArray: true,
    type: FacilityPermissionsDto,
  })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => FacilityPermissionsDto)
  facilityPermissions?: FacilityPermissionsDto[];
}
