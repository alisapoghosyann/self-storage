import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsString,
  IsArray,
  IsOptional,
  IsNumber,
  IsBoolean,
} from 'class-validator';

export class CreateCompanyWebsiteDTO {
  @ApiProperty({
    type: Number,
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

    return arrayData;
  })
  facilityIds!: number[];

  @ApiProperty({ type: String, required: true, example: 'www.test.com' })
  @IsString()
  @Type(() => String)
  url!: string;

  @ApiProperty({ type: String, required: true, example: 'example@test.com' })
  @IsString()
  @Type(() => String)
  recipientEmail!: string;

  @ApiProperty({ type: String, required: true, example: 'example@test.com' })
  @IsString()
  @Type(() => String)
  senderEmail!: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Favicon image',
    required: false,
  })
  @IsOptional()
  faviconImage?: Express.Multer.File;
}

export class UpdateCompanyWebsiteDTO {
  @ApiPropertyOptional({
    type: Number,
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

    return arrayData;
  })
  facilityIds?: number[];

  @ApiPropertyOptional({
    type: String,
    required: false,
    example: 'www.test.com',
  })
  @IsString()
  @IsOptional()
  @Type(() => String)
  url?: string;

  @ApiPropertyOptional({
    type: String,
    required: false,
    example: 'example@test.com',
  })
  @IsString()
  @IsOptional()
  @Type(() => String)
  recipientEmail?: string;

  @ApiPropertyOptional({
    type: String,
    required: false,
    example: 'example@test.com',
  })
  @IsString()
  @IsOptional()
  @Type(() => String)
  senderEmail?: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Favicon image',
    required: false,
  })
  @IsOptional()
  faviconImage?: Express.Multer.File;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Favicon image',
    required: false,
  })
  @IsOptional()
  facilityLogo?: Express.Multer.File;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Favicon image',
    required: false,
  })
  @IsOptional()
  landingLogo?: Express.Multer.File;

  @ApiPropertyOptional({
    type: String,
    required: false,
    example: 'Arial',
  })
  @IsString()
  @IsOptional()
  fontFamily?: string;

  @ApiPropertyOptional({
    type: Number,
    required: false,
    example: 10,
  })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  borderRadius?: number;

  @ApiPropertyOptional({
    type: Number,
    required: false,
    example: 2,
  })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  borderWidth?: number;

  @ApiPropertyOptional({
    type: String,
    required: false,
    example: '0px 4px 6px rgba(0, 0, 0, 0.1)',
  })
  @IsString()
  @IsOptional()
  shadow?: string;

  @ApiPropertyOptional({
    type: String,
    required: false,
    example: '#000000',
  })
  @IsString()
  @IsOptional()
  borderColor?: string;

  @ApiPropertyOptional({
    type: String,
    required: false,
    example: '#ff0000',
  })
  @IsString()
  @IsOptional()
  primaryColor?: string;

  @ApiPropertyOptional({
    type: String,
    required: false,
    example: '#00ff00',
  })
  @IsString()
  @IsOptional()
  secondaryColor?: string;

  @ApiPropertyOptional({
    type: String,
    required: false,
    example: '#0000ff',
  })
  @IsString()
  @IsOptional()
  tertinaryColor?: string;

  @ApiPropertyOptional({
    type: Boolean,
    required: false,
    example: true,
  })
  @IsBoolean()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value === 'true';
    } else {
      return value;
    }
  })
  @IsOptional()
  isCompanyWebsite?: boolean;
}
