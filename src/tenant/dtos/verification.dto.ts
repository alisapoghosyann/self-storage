import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';

enum SendTypeEnum {
  phone = 'phoneNumber',
  email = 'email',
}

export enum VerificationTypeEnum {
  Manual = 'Manual',
  Automated = 'Automated',
}

export class AddOrChangeVerificationDto {
  @ApiPropertyOptional({ type: Date })
  @IsDate()
  @ValidateIf((o) => o.isForNextStep)
  @Transform(({ value }) => {
    if (!value) {
      return undefined;
    }

    return new Date(value);
  })
  dateOfBirth!: Date;

  @ApiProperty({ type: String, example: 'Manual' })
  @IsEnum(VerificationTypeEnum)
  verificationType!: VerificationTypeEnum;

  @ApiPropertyOptional({
    type: 'array',
    items: {
      type: 'string',
      format: 'binary',
    },
    description: 'Documents for verification',
  })
  @IsOptional()
  documents?: Express.Multer.File[];

  @ApiPropertyOptional({ type: 'array', items: { type: 'string' } })
  @IsArray()
  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return [];
    try {
      value = value.split(',');
      return Array.isArray(value) ? value.map(Number) : [Number(value)];
    } catch (error: any) {
      console.log(error);
      return [];
    }
  })
  documentsToRemove!: number[];

  @ApiProperty()
  @IsBoolean()
  @Transform(({ value }) =>
    value && typeof value === 'string' ? value === 'true' : undefined
  )
  isForNextStep!: boolean;
}

export class SendDocumentsDto {
  @ApiPropertyOptional({
    type: 'array',
    items: {
      type: 'string',
      format: 'binary',
    },
    description: 'Documents for verification',
  })
  @IsOptional()
  documents?: Express.Multer.File[];
}

export class SendUploadUrlDto {
  @ApiProperty()
  @ValidateIf((o) => o.sendingType === SendTypeEnum.email)
  @IsNotEmpty()
  email!: string;

  @ApiProperty()
  @ValidateIf((o) => o.sendingType === SendTypeEnum.phone)
  @IsNotEmpty()
  phoneNumber!: string;

  @ApiProperty({ type: String, enum: SendTypeEnum })
  @IsEnum(SendTypeEnum)
  @IsNotEmpty()
  sendingType!: SendTypeEnum;
}

export class SendSignUrlDto {
  @ApiProperty()
  @ValidateIf((o) => o.sendingType === SendTypeEnum.email)
  @IsNotEmpty()
  email!: string;

  @ApiProperty()
  @ValidateIf((o) => o.sendingType === SendTypeEnum.phone)
  @IsNotEmpty()
  phoneNumber!: string;

  @ApiProperty({ type: String, enum: SendTypeEnum })
  @IsEnum(SendTypeEnum)
  @IsNotEmpty()
  sendingType!: SendTypeEnum;

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  signUrl!: string;
}
