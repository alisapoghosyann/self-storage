import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsArray,
  MaxLength,
  Matches,
} from 'class-validator';
import { PhoneDto } from './portal-user.dto';

export class CreateCompanyAdminDto {
  @ApiProperty({ type: String, required: true, example: 'FirstName' })
  @IsString()
  firstName!: string;

  @ApiProperty({ type: String, required: false, example: 'LastName' })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiProperty({ type: String, required: true, example: 'Pass1234!' })
  @IsString()
  password!: string;

  @ApiProperty({ type: String, required: true, example: 'test@test.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ type: String, required: true, example: 'Test User' })
  @IsString()
  @Matches(/^[A-Za-z\s-]+$/, {
    message: 'jobTitle must contain only alphabetic characters and spaces.',
  })
  @MaxLength(100, { message: 'jobTitle must not exceed 100 characters.' })
  jobTitle!: string;

  @ApiProperty({ type: PhoneDto, required: true, isArray: true })
  @IsArray()
  phone!: PhoneDto[];
}
