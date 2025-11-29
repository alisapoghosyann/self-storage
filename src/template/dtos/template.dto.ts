import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, IsArray, IsOptional, IsEnum } from 'class-validator';
import { DocumentTemplateTypeEnum } from '../entities/document-template.entity';

export class CreateTemplateDocDto {
  @ApiProperty({
    type: String,
    description: 'Template name',
    example: 'Test Name',
  })
  @IsString()
  name!: string;

  @ApiProperty({ type: String, isArray: true, description: 'Facility names' })
  @Transform(({ value }) => {
    let data: any;

    if (!value) return;

    try {
      data = Array.isArray(JSON.parse(value))
        ? JSON.parse(value)
        : [JSON.parse(value)];
    } catch (_: any) {
      console.log(_);
      data = Array.isArray(JSON.parse(`[${value}]`))
        ? data
        : [JSON.parse(`[${value}]`)];
    }

    return data.map((id: string) => {
      if (Number.isNaN(Number(id))) {
        throw new BadRequestException('Error during facilty Id parsing');
      }

      return Number(id);
    });
  })
  @IsArray()
  facilityIds!: number[];

  @ApiProperty({
    type: String,
    isArray: true,
    description: 'Used Template variables',
  })
  @Transform(({ value }) => {
    let data;

    try {
      data = Array.isArray(JSON.parse(value)) ? JSON.parse(value) : [value];
    } catch (_: any) {
      console.log(_);
      data = JSON.parse(`["${value}"]`);
    }

    if (data.includes(',')) {
      data = data.split(',');
    }

    return data;
  })
  @IsArray()
  variables!: string[];

  @ApiProperty({
    type: String,
    enum: DocumentTemplateTypeEnum,
    description: 'Template type',
  })
  @IsEnum(DocumentTemplateTypeEnum)
  type!: DocumentTemplateTypeEnum;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Template Json Data',
  })
  docTemplate?: Express.Multer.File;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Template Image',
  })
  templateImage?: Express.Multer.File;
}

export class EditTemplateDto extends PartialType(CreateTemplateDocDto) {}

export class ChangeDefaultTemplateDto {
  @ApiProperty({ type: Boolean, required: true, example: true })
  @IsEnum(DocumentTemplateTypeEnum)
  type!: DocumentTemplateTypeEnum;
}
