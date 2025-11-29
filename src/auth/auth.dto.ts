import { ApiProperty, IntersectionType } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, IsEmail } from 'class-validator';
import {} from 'sequelize-typescript';

export class PasswordDto {
  @ApiProperty({
    type: String,
    description:
      'Password with at least one uppercase letter, one lowercase letter, one digit, and one special character',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(
    /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>])[A-Za-z0-9!@#$%^&*(),.?":{}|<>]{8,}$/,
    {
      message:
        'Password must have at least one uppercase letter, one lowercase letter, one digit, one special character, and a minimum of 8 characters',
    }
  )
  password!: string;
}

export class EmailDto {
  @ApiProperty({ type: String })
  @IsEmail()
  @IsNotEmpty()
  email!: string;
}

export class HashDto {
  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  hash!: string;
}

export class ResetHashDto {
  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  resetHash!: string;
}

export class EmailPassDto extends IntersectionType(EmailDto, PasswordDto) {}
