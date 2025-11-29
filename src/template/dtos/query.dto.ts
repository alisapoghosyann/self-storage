import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { DocumentTemplateTypeEnum } from '../entities/document-template.entity';
import { BadRequestException } from '@nestjs/common';

export class GetAllTemplatesQueryDto {
  @ApiPropertyOptional({
    type: String,
    description: 'Facility Names',
    isArray: true,
  })
  @Transform(({ value }) => {
    typeof value === 'string' ? [value] : value;
  })
  @IsOptional()
  @IsArray()
  facilityIds?: number[];

  @ApiPropertyOptional({ type: String, description: 'Template Name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    type: String,
    enum: DocumentTemplateTypeEnum,
    description: 'Template Type',
  })
  @IsOptional()
  @IsEnum(DocumentTemplateTypeEnum)
  type?: DocumentTemplateTypeEnum;

  @ApiPropertyOptional({ type: Number, example: 1, description: 'Page' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({
    type: Number,
    example: 10,
    description: 'Count of elements on the page',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  pageSize?: number;
}

export class GetFileQuery {
  @ApiProperty({ type: String })
  @IsString()
  name!: string;

  @ApiProperty({ type: String })
  @IsString()
  @IsOptional()
  type?: 'file' | 'verified-docs' | 'template';
}

export class SingleTemplateQueryDto {
  @ApiPropertyOptional({ type: Boolean })
  @Transform(({ value }) => {
    if (!value) return;

    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value === 'string') return value === 'true';

    throw new BadRequestException('Error during withJson field parsing');
  })
  @IsOptional()
  @IsBoolean()
  withJson?: boolean;
}
