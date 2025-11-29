import { FileValidator } from '@nestjs/common';
import { Express } from 'express';

export class FileSizeValidationPipe extends FileValidator<
  Record<string, any>,
  Express.Multer.File
> {
  constructor(options?: Record<string, any>) {
    if (options) {
      super(options);
    } else {
      super({ maxFileSize: 5 * 1024 * 1024 });
    }
  }

  isValid(file: Express.Multer.File): boolean {
    const maxFileSize = this.validationOptions?.maxFileSize;
    return file.size <= maxFileSize;
  }

  buildErrorMessage(): string {
    const maxFileSize = this.validationOptions?.maxFileSize;
    return `File size exceeds the maximum limit of ${maxFileSize} bytes.`;
  }
}
