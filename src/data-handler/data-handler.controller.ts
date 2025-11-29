import {
  Controller,
  Delete,
  Get,
  ParseFilePipe,
  Post,
  Query,
  Res,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FileSizeValidationPipe } from './pipes/size-validation.pipe';
import { FileTypeValidationPipe } from './pipes/type-validation.pipe';
import { DataHandlerService } from './data-handler.service';
import { FileGuard } from '@/auth/guards/doc-file.guard';
import { S3Service } from './s3.service';
import { Response } from 'express';
import { GetFileQuery } from '../template/dtos/query.dto';
import { IsAuth, IsAuthAdmin } from '@/auth/decorators/auth.decorator';

@ApiTags('File')
@Controller('file')
export class DataHandlerController {
  constructor(
    private readonly dataHandlerService: DataHandlerService,
    private readonly s3Service: S3Service
  ) {}

  @Get('verifiedDoc')
  @ApiOperation({ summary: 'Get file from Cloud by name' })
  @ApiQuery({
    name: 'name',
    type: String,
    description: 'Name of the file in cloud',
  })
  @IsAuth()
  @ApiResponse({ status: 200, description: 'Returns an image stream' })
  async getVerifiedDoc(@Res() res: Response, @Query('name') name: string) {
    const { streamBody, mimeType } = await this.s3Service.readStream(
      name,
      'verified-docs'
    );
    const contentDisposition = 'attachment';

    res.setHeader(
      'Content-Disposition',
      `${contentDisposition}; filename="${name}"`
    );
    res.setHeader('Content-type', mimeType as string);
    return streamBody.pipe(res);
  }

  @Post('upload')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload single file to cloud' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @IsAuth()
  async addFile(
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
        validators: [
          new FileSizeValidationPipe(),
          new FileTypeValidationPipe({
            allowedMimeTypes: [
              'image/jpeg',
              'image/png',
              'image/svg',
              'image/webp',
            ],
          }),
        ],
      })
    )
    file: Express.Multer.File
  ) {
    const fileName = await this.dataHandlerService.uploadData([file], {
      addDate: true,
    });
    return { message: 'Data Uploaded', fileName };
  }

  @Post('template-images')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ description: 'Add template images (admin)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    },
  })
  @IsAuth()
  @UseInterceptors(FilesInterceptor('files'))
  addTemplateImages(@UploadedFiles() files: Array<Express.Multer.File>) {
    return this.dataHandlerService.uploadData(files, { addDate: false });
  }

  @Delete('remove-many')
  @ApiOperation({ summary: 'Delete multiple files from cloud' })
  @ApiQuery({
    name: 'names',
    type: [String],
    description: 'Array of file names to delete',
  })
  @ApiResponse({ status: 200, description: 'Files Deleted' })
  @IsAuthAdmin()
  async deleteMultipleFiles(@Query('names') fileNames: string[]) {
    const result = await this.dataHandlerService.deleteMany(fileNames);
    return result;
  }

  @Get('name')
  @ApiOperation({ summary: 'Get file from Cloud by name' })
  @ApiQuery({
    name: 'name',
    type: String,
    description: 'Name of the file in cloud',
  })
  @UseGuards(FileGuard)
  @ApiResponse({ status: 200, description: 'Returns an image stream' })
  async getFile(@Res() res: Response, @Query() query: GetFileQuery) {
    const { streamBody, mimeType } = await this.s3Service.readStream(
      query.name,
      query.type || 'file'
    );
    const contentDisposition =
      mimeType === 'application/pdf' ? 'attachment' : 'inline';

    res.setHeader(
      'Content-Disposition',
      `${contentDisposition}; filename="${query.name}"`
    );
    res.setHeader('Content-type', mimeType || 'image/png');
    return streamBody.pipe(res);
  }

  @Post('uploadAndResize')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload single file to cloud' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @IsAuth()
  async uploadAndResize(
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
        validators: [
          new FileTypeValidationPipe({
            allowedMimeTypes: [
              'image/jpeg',
              'image/png',
              'image/svg',
              'image/webp',
            ],
          }),
        ],
      })
    )
    file: Express.Multer.File
  ) {
    const fileName = await this.dataHandlerService.uploadAndOptimizeData(file);
    return { message: 'Data Uploaded', fileName };
  }

  @Delete('removeResized')
  @ApiOperation({
    summary: 'Delete image with optimized from cloud by entered query',
  })
  @ApiQuery({
    name: 'name',
    type: String,
    description: 'Name of the file to delete',
  })
  @IsAuth()
  @ApiResponse({ status: 200, description: 'File Deleted' })
  async deleteOptimizedWithOriginal(@Query('name') name: string) {
    const data = await this.dataHandlerService.deleteOptimizedAndOriginal(name);
    return data;
  }
}
