import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

export interface FileValidationOptions {
  maxSize?: number;
  allowedTypes?: string[];
  requireFilesInEachField?: boolean;
}

@Injectable()
export class FilesFieldsValidationPipe implements PipeTransform {
  private readonly options: Required<FileValidationOptions>;

  constructor(options: FileValidationOptions = {}) {
    this.options = {
      maxSize: options.maxSize ?? 5 * 1024 * 1024,
      allowedTypes: options.allowedTypes ?? [
        'image/jpeg',
        'image/png',
        'video/mp4',
      ],
      requireFilesInEachField: options.requireFilesInEachField ?? false,
    };
  }

  transform(value: Record<string, Express.Multer.File[]>): any {
    if (!value || typeof value !== 'object') {
      throw new BadRequestException('Invalid file upload format');
    }

    for (const [fieldName, files] of Object.entries(value)) {
      if (!Array.isArray(files) || files.length === 0) {
        if (this.options.requireFilesInEachField) {
          throw new BadRequestException(
            `Field "${fieldName}" requires at least one file`
          );
        }
        continue;
      }

      for (const file of files) {
        if (!this.options.allowedTypes.includes(file.mimetype)) {
          throw new BadRequestException(
            `Invalid file type in "${fieldName}": ${file.originalname}`
          );
        }

        if (file.size > this.options.maxSize) {
          throw new BadRequestException(
            `File too large in "${fieldName}": ${file.originalname}`
          );
        }
      }
    }

    return value;
  }
}
