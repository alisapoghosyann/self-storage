import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation } from '@nestjs/swagger';
import { TemplateService } from './template.service';
import {
  ChangeDefaultTemplateDto,
  CreateTemplateDocDto,
  EditTemplateDto,
} from './dtos/template.dto';
import { DatabaseService } from '@/database/database.service';
import {
  GetAllTemplatesQueryDto,
  SingleTemplateQueryDto,
} from './dtos/query.dto';
import { TemplateIdParamDto } from './dtos/param.dto';
import { CompanyIdDto } from '@/common';
import { IsAuthAdmin } from '@/auth/decorators/auth.decorator';

@Controller('template')
export class TemplateController {
  constructor(
    private readonly templateService: TemplateService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Get all templates' })
  async getCompanyTemplates(
    @Param() param: CompanyIdDto,
    @Query() query: GetAllTemplatesQueryDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.templateService.getAllTemplates.bind(this.templateService),
      param.companyId
    );

    return wrapper(query);
  }

  @Get('/:companyId/:templateId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Get template by ID' })
  async getCompanyTemplateById(
    @Param() param: TemplateIdParamDto,
    @Query() query: SingleTemplateQueryDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.templateService.getTemplateDataById.bind(this.templateService),
      param.companyId
    );

    return wrapper(param.templateId, query);
  }

  @Post('/:companyId')
  @ApiOperation({ summary: 'Create template for document' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'docTemplate', maxCount: 1 },
      { name: 'templateImage', maxCount: 1 },
    ])
  )
  @IsAuthAdmin()
  async createNewtemplate(
    @UploadedFiles(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [],
      })
    )
    files: {
      docTemplate: Express.Multer.File[];
      templateImage: Express.Multer.File[];
    },
    @Body() payload: CreateTemplateDocDto,
    @Param() param: CompanyIdDto
  ) {
    console.log('IN POST');
    const wrapper = await this.databaseService.wrapSwitch(
      this.templateService.createNewTemplate.bind(this.templateService),
      param.companyId
    );

    return wrapper(files.docTemplate[0], files.templateImage[0], payload);
  }

  @Patch('/:companyId/changeDefault/:templateId')
  @ApiOperation({
    summary: 'Change Default Template',
    description: 'Change Default template by entered type',
  })
  @IsAuthAdmin()
  async changeDefaultTemplate(
    @Param() params: TemplateIdParamDto,
    @Body() body: ChangeDefaultTemplateDto
  ) {
    console.log('IN PATCH');

    const wrapper = await this.databaseService.wrapSwitch(
      this.templateService.changeDefaultTemplate.bind(this.templateService),
      params.companyId
    );

    return wrapper(params.templateId, body.type);
  }

  @Patch('/:companyId/:templateId')
  @ApiOperation({ summary: 'Update template for document' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'docTemplate', maxCount: 1 },
      { name: 'templateImage', maxCount: 1 },
    ])
  )
  @IsAuthAdmin()
  async UpdateTemplateData(
    @Body() payload: EditTemplateDto,
    @Param() param: TemplateIdParamDto,
    @UploadedFiles(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [],
      })
    )
    files: {
      docTemplate?: Express.Multer.File[];
      templateImage?: Express.Multer.File[];
    }
  ) {
    console.log('IN PATCH');

    const wrapper = await this.databaseService.wrapSwitch(
      this.templateService.updateTemplate.bind(this.templateService),
      param.companyId
    );

    return wrapper(
      param.templateId,
      payload,
      files.docTemplate?.[0],
      files.templateImage?.[0]
    );
  }

  @Delete('/:companyId/:templateId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Delete template' })
  async deleteTemplateData(@Param() param: TemplateIdParamDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.templateService.deleteTemplate.bind(this.templateService),
      param.companyId
    );

    return wrapper(param.templateId);
  }
}
