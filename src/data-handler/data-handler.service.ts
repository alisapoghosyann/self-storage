import { getMimeTypeFromExtension } from '@/data-handler/helpers/file-mimetype.helper';

import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import sharp from 'sharp';
import { CompanyFile } from './entities/company-file.entity';
import { processLargeImage } from './helpers/image-resize.helper';
import { IUploadOptions, IUploadResult } from './data-handler.interface';
import { ExpirationTimes } from '@/auth/constants';
import * as jwt from 'jsonwebtoken';
import { JwtService, JwtVerifyOptions } from '@nestjs/jwt';
import { S3Service } from './s3.service';
import { generateKeyForS3, getS3Url } from './helpers/s3-keygen.helper';
import { envVar } from '@/config';

@Injectable()
export class DataHandlerService {
  FElink: string | undefined;

  constructor(
    private jwtService: JwtService,
    private readonly s3Service: S3Service
  ) {
    const linkFEHost = envVar.CLIENT_HOST;
    const linkFEPort = envVar.CLIENT_PORT;
    if (linkFEHost && linkFEPort) {
      this.FElink =
        linkFEHost.includes('localhost') || linkFEHost.includes('127.0.0.1')
          ? `${linkFEHost}:${linkFEPort}`
          : linkFEHost;
    }
  }

  async uploadData(
    files: Express.Multer.File[],
    { addDate = true, addResized = false, modelName, modelId }: IUploadOptions
  ): Promise<IUploadResult> {
    if (!files.length) {
      throw new BadRequestException('file is missing');
    }

    const sizes = {
      small: { width: 122, height: 85 },
      medium: { width: 120, height: 120 },
      large: { width: 435, height: 200 },
    };

    const result: IUploadResult = { originalFileNames: [] };

    await Promise.all(
      files.map(async (file, index) => {
        const currentTime = Date.now();
        const sanitizedFileName = file.originalname.replace(
          /[^a-zA-Z0-9!@#$%()_\-.=+[\]{}|;~]/g,
          '_'
        );

        try {
          if (addResized) {
            for (const [sizeName, dimensions] of Object.entries(sizes) as [
              keyof typeof sizes,
              { width: number; height: number },
            ][]) {
              const resizedImageBuffer = await sharp(file.buffer)
                .resize(dimensions.width, dimensions.height, {
                  fit: 'inside',
                  withoutEnlargement: true,
                })
                .toFormat('webp', { quality: 80 })
                .toBuffer();

              const redactedFileName = `${currentTime}_${sizeName}_${sanitizedFileName}`;

              const s3Key = generateKeyForS3(redactedFileName, 'file');
              await this.s3Service.uploadToS3(
                resizedImageBuffer,
                'image/webp',
                s3Key
              );

              if (!result.optimizedImageNames) {
                result.optimizedImageNames = [{ [sizeName]: redactedFileName }];
              } else {
                result.optimizedImageNames[index][sizeName] = redactedFileName;
              }
            }
          }

          const isImage = file.mimetype.startsWith('image/');
          const fileBuffer = isImage
            ? await sharp(file.buffer)
                // .extract({ left: 0, top: 0, width: 980, height: 1386 }) // example cropx
                .toFormat('webp', { quality: 80 })
                .toBuffer()
            : file.buffer;

          const redactedFileName = addDate
            ? `${currentTime}_${sanitizedFileName}`
            : sanitizedFileName;

          const fileType = isImage
            ? 'image/webp'
            : getMimeTypeFromExtension(file.originalname) || file.mimetype;

          const s3Key = generateKeyForS3(redactedFileName, 'file');
          await this.s3Service.uploadToS3(fileBuffer, file.mimetype, s3Key);

          let fileSizeMB = file.size / (1024 * 1024);
          fileSizeMB =
            fileSizeMB < 0.01 ? 0.01 : parseFloat(fileSizeMB.toFixed(2));

          if (modelName && modelId) {
            const fileData = await CompanyFile.create({
              modelId,
              modelName,
              fileName: redactedFileName,
              fileType: fileType || null,
              fileSize: fileSizeMB,
            });

            if (!result.itemsId) {
              result.itemsId = [fileData.id];
            } else {
              result.itemsId.push(fileData.id);
            }
          }

          result.originalFileNames.push(redactedFileName);
        } catch (error) {
          console.error(error, 'error');
        }
      })
    );

    return result;
  }

  async uploadDocuments(
    files: Express.Multer.File[],
    modelName: string,
    modelId: number,
    type: 'docs' | 'verified_doc' = 'docs'
  ) {
    const currentTime = Date.now();
    const docNames: { name: string; id: number; documentSize: number }[] = [];
    await Promise.all(
      files.map(async (file) => {
        const sanitizedFileName = file.originalname.replace(
          /[^a-zA-Z0-9!@#$%()_\-.=+[\]{}|;~]/g,
          '_'
        );
        const redactedFileName = `${currentTime}_${type}_${sanitizedFileName}`;

        const fileType =
          getMimeTypeFromExtension(file.originalname) || file.mimetype;
        const s3Key = generateKeyForS3(
          redactedFileName,
          type == 'docs' ? 'template' : 'verified-docs'
        );
        await this.s3Service.uploadToS3(file.buffer, file.mimetype, s3Key);

        let fileSizeMB = file.size / (1024 * 1024);
        fileSizeMB =
          fileSizeMB < 0.01 ? 0.01 : parseFloat(fileSizeMB.toFixed(2));

        const createdFile = await CompanyFile.create({
          modelName,
          modelId,
          fileType,
          fileName: redactedFileName,
          fileSize: fileSizeMB,
          fileUrl: getS3Url(s3Key),
        });
        docNames.push({
          name: redactedFileName,
          documentSize: fileSizeMB,
          id: createdFile.id as number,
        });
      })
    );

    return docNames;
  }

  async uploadVerifiedDocument(fileBuffer: Buffer, modelId: number) {
    const currentTime = Date.now();
    const redactedFileName = `${currentTime}_docs_${modelId}-ren`;

    const s3Key = generateKeyForS3(redactedFileName, 'file');
    await this.s3Service.uploadToS3(fileBuffer, 'application/pdf', s3Key);

    await CompanyFile.create({
      modelName: 'verified_doc',
      modelId,
      fileType: 'application/pdf',
      fileName: redactedFileName,
    });

    return redactedFileName;
  }

  async deleteMany(fileNames: string[]) {
    if (!fileNames || fileNames.length === 0) {
      throw new BadRequestException('No file names provided');
    }

    const deleteResults = [];

    for (const fileName of fileNames) {
      try {
        const fullKey = generateKeyForS3(fileName, 'file');
        const result = await this.s3Service.deleteFromS3(fullKey);
        deleteResults.push(result);
      } catch (error) {
        console.error(error);
        deleteResults.push(false);
      }
    }

    return deleteResults;
  }

  async uploadAndOptimizeData(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('file is missing');
    }

    if (file.size > 100 * 1024 * 1024) {
      const optimizedImage = await processLargeImage(file);
      return this.uploadData([optimizedImage], { addResized: true });
    } else {
      return this.uploadData([file], { addResized: true });
    }
  }

  async deleteOptimizedAndOriginal(fileName: string): Promise<boolean> {
    if (fileName === '1739449921893_large_ocean1.jpg') return true;
    try {
      const sizes = {
        small: { width: 122, height: 85 },
        medium: { width: 120, height: 120 },
        large: { width: 435, height: 200 },
      };

      const baseName = fileName.replace(/^\d+_/, '');
      const timestamp = fileName.match(/^\d+/)?.[0] || '';

      const originalFileName = `${timestamp}_${baseName}`;
      const fullKey = generateKeyForS3(originalFileName, 'file');
      await this.s3Service.deleteFromS3(fullKey);

      for (const sizeName of Object.keys(sizes)) {
        const resizedFileName = `${timestamp}_${sizeName}_${baseName.replace(/\.[^/.]+$/, '.webp')}`;
        const fullKey = generateKeyForS3(resizedFileName, 'file');
        await this.s3Service.deleteFromS3(fullKey);
      }

      return true;
    } catch (error) {
      Logger.error(error);
      throw new NotFoundException(
        'The specified file could not be found or there was an issue with Azure Blob Storage'
      );
    }
  }

  async removeItemFromDBAndCloud(
    fileId?: number,
    fileName?: string,
    modelName?: string,
    modelId?: string
  ) {
    if (!fileName && !fileId && !(modelName && modelId)) {
      throw new BadRequestException('File Name or Id is required');
    }

    try {
      if (modelName && modelId) {
        const dbData = await CompanyFile.findOne({
          where: { modelName, modelId },
        });

        if (!dbData) {
          return false;
        }
        const fullKey = generateKeyForS3(dbData.fileName, 'file');
        await this.s3Service.deleteFromS3(fullKey);
        dbData.destroy();
        return true;
      }

      if (fileName) {
        const fullKey = generateKeyForS3(fileName, 'file');
        await this.s3Service.deleteFromS3(fullKey);

        const dbData = await CompanyFile.findOne({ where: { fileName } });

        if (dbData) {
          dbData.destroy();
          return true;
        }
      } else if (fileId) {
        const dbData = await CompanyFile.findByPk(fileId);

        if (dbData) {
          const fullKey = generateKeyForS3(dbData.fileName, 'file');
          await this.s3Service.deleteFromS3(fullKey);
          await dbData.destroy();

          return true;
        }
      }

      return false;
    } catch (error) {
      Logger.error(error);
      throw new NotFoundException(
        'The specified file could not be found or there was an issue with Azure Blob Storage'
      );
    }
  }

  createUploadUrl = (modelName: string, modelId: number, companyId: number) => {
    const hash = jwt.sign(
      {
        modelName,
        modelId,
      },
      envVar.TOKEN.uploadSecret,
      {
        expiresIn: ExpirationTimes.UPLOAD_TOKEN,
      }
    );

    const uploadUrl = `${this.FElink}/upload-doc/?uploadHash=${hash}&companyId=${companyId}`;

    return uploadUrl;
  };

  async parseUploadUrl(hash: string): Promise<jwt.JwtPayload> {
    try {
      const verifyOptions: JwtVerifyOptions = {
        secret: envVar.TOKEN.uploadSecret,
      };

      const decoded = await this.jwtService.verifyAsync<jwt.JwtPayload>(
        hash,
        verifyOptions
      );

      return decoded;
    } catch (error) {
      console.error('JWT decode error:', error);
      throw new BadRequestException('Error during decoding the upload hash');
    }
  }

  async getTenantDocuments(tenantId: number) {
    const tenantData = await CompanyFile.findAll({
      where: { modelName: 'tenant', modelId: tenantId },
    });

    return tenantData;
  }

  async getDocumentTemplate(templateId: number) {
    const templateData = await CompanyFile.findOne({
      where: { modelId: templateId, modelName: 'doc_template' },
    });

    return templateData;
  }

  async getNameOfVerifiedDoc(rentalId: number): Promise<null | string> {
    const file = await CompanyFile.findOne({
      where: {
        modelId: rentalId,
        modelName: 'verified_doc',
      },
    });

    return file && file.fileName;
  }
}
