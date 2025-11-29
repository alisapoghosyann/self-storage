import { FileValidator } from '@nestjs/common';
import { Express } from 'express';

export class FileTypeValidationPipe extends FileValidator<
  Record<string, any>,
  Express.Multer.File
> {
  constructor(options?: Record<string, any>) {
    if (options) {
      super(options);
    } else {
      super({
        allowedMimeTypes: [
          'image/jpeg',
          'image/png',
          'image/svg',
          'image/webp',
        ],
      });
    }
  }

  isValid(file: Express.Multer.File): boolean {
    const allowedMimeTypes = this.validationOptions?.allowedMimeTypes || [];

    if (
      allowedMimeTypes.length > 0 &&
      !allowedMimeTypes.includes(file.mimetype)
    ) {
      return false;
    }

    return true;
  }

  buildErrorMessage(): string {
    const allowedMimeTypes = this.validationOptions?.allowedMimeTypes || [];

    let errorMessage = 'Invalid file type.';

    if (allowedMimeTypes.length > 0) {
      errorMessage += ` Allowed MIME types: ${allowedMimeTypes.join(', ')}.`;
    }

    return errorMessage;
  }
}
