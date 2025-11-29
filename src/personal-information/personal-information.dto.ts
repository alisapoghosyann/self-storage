import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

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
  @IsOptional()
  @IsString()
  country?: string;

  @ApiProperty({ type: String, required: true, example: 'California' })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({ type: String, required: true, example: 'Los Angeles' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({ type: String, required: true, example: '1234 Elm Street' })
  @IsOptional()
  @IsString()
  streetAddress!: string;

  @ApiProperty({ type: String, required: true, example: '90001' })
  @IsOptional()
  @IsString()
  postalCode?: string;
}
