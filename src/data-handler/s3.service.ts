import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable, NotFoundException } from '@nestjs/common';
import { envVar } from '@/config';
import { generateKeyForS3, getS3Url } from './helpers/s3-keygen.helper';

@Injectable()
export class S3Service {
  private readonly s3Client: S3Client;

  constructor() {
    this.s3Client = new S3Client({
      region: envVar.S3.storageInfo.region,
      credentials: {
        accessKeyId: envVar.S3.keys.access,
        secretAccessKey: envVar.S3.keys.secret,
      },
    });
  }

  async uploadToS3(buffer: Buffer, mimeType: string, key: string) {
    const params = {
      Bucket: envVar.S3.storageInfo.bucket,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      ContentDisposition: 'inline',
    } as const;

    const s3Response = await this.s3Client.send(new PutObjectCommand(params));

    const url = getS3Url(key);

    return { ...s3Response, url };
  }

  async deleteFromS3(key: string) {
    try {
      const listParams = {
        Bucket: envVar.S3.storageInfo.bucket,
        Prefix: key,
      };

      const listedObjects = await this.s3Client.send(
        new ListObjectsV2Command(listParams)
      );

      if (!listedObjects.Contents || listedObjects.Contents.length === 0) {
        return { message: 'No objects found to delete' };
      }

      const deleteParams = {
        Bucket: envVar.S3.storageInfo.bucket,
        Delete: {
          Objects: listedObjects.Contents.map((item) => ({ Key: item.Key! })),
          Quiet: true,
        },
      };

      const deleteResponse = await this.s3Client.send(
        new DeleteObjectsCommand(deleteParams)
      );

      return deleteResponse;
    } catch (error: unknown) {
      if (error)
        throw new Error(`Failed to delete S3 object with key "${key}"`);
    }
  }

  async readStream(
    fileName: string,
    containerType: 'file' | 'verified-docs' | 'template'
  ): Promise<{
    streamBody: NodeJS.ReadableStream;
    mimeType: string | undefined;
  }> {
    try {
      const s3Key = generateKeyForS3(fileName, containerType);

      const headCommand = new HeadObjectCommand({
        Bucket: envVar.S3.storageInfo.bucket,
        Key: s3Key,
      });

      const headResult = await this.s3Client.send(headCommand);
      const mimeType = headResult.ContentType;

      const getCommand = new GetObjectCommand({
        Bucket: envVar.S3.storageInfo.bucket,
        Key: s3Key,
      });

      const getResult = await this.s3Client.send(getCommand);

      const streamBody = getResult.Body as NodeJS.ReadableStream;

      if (!streamBody) {
        throw new NotFoundException('Data Not Found');
      }

      return { streamBody, mimeType };
    } catch (error) {
      console.error('S3 readStream error:', error);
      throw new NotFoundException('Data not found');
    }
  }
}
