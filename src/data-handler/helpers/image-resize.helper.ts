import { ServiceUnavailableException } from '@nestjs/common';
import sharp from 'sharp';

export const processLargeImage = async (
  file: Express.Multer.File
): Promise<Express.Multer.File> => {
  try {
    const processedBuffer = await sharp(file.buffer)
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();

    return {
      ...file,
      buffer: processedBuffer,
      originalname: file.originalname,
      mimetype: 'image/webp',
      size: processedBuffer.length,
    };
  } catch (error) {
    console.error('Error processing large image:', error);
    throw new ServiceUnavailableException('Failed to process image');
  }
};
