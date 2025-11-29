import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateCompanyDto {
  @ApiProperty({ example: 'ExampleCompany' })
  @IsString({})
  @IsNotEmpty()
  @MinLength(1)
  companyName!: string;
}

export class UpdateCompanyProfileDto {
  @ApiPropertyOptional({ example: 'Example Company' })
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Profile picture of the company',
  })
  @IsOptional()
  companyImage?: Express.Multer.File;

  @ApiPropertyOptional({ type: Boolean, example: false })
  @Transform(({ value }) => {
    if (typeof value === 'boolean') {
      return value;
    }

    return value === 'true';
  })
  @IsOptional()
  @IsBoolean()
  removeCompanyLogo?: boolean;
}
