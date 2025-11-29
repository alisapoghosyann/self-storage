import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  Query,
  Patch,
  Delete,
  Req,
  UseInterceptors,
  ParseFilePipe,
  UploadedFile,
  UploadedFiles,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiTags, ApiOperation, ApiQuery, ApiConsumes } from '@nestjs/swagger';
import { WebsiteService } from './website.service';
import {
  CreateCompanyWebsiteDTO,
  UpdateCompanyWebsiteDTO,
} from './dtos/website.dto';
import { DatabaseService } from '@/database/database.service';
import { GetAllWebsitesDto, CompanyWebsiteDeploy } from './dtos/query.dto';
import { CompanyWebsiteDto, FacilityWebsiteDto } from './dtos/param.dto';
import {
  FileFieldsInterceptor,
  FileInterceptor,
} from '@nestjs/platform-express';
import { DeployService } from './deploy.service';
import { CompanyIdDto } from '@/common';
import { Website } from './entities/website.entity';
import { IsAuthAdmin } from '@/auth/decorators/auth.decorator';
import { apiQuery } from '@/common/constants';

@ApiTags('Website')
@Controller('website')
export class WebsiteController {
  constructor(
    private readonly websiteService: WebsiteService,
    private readonly databaseService: DatabaseService,
    private readonly deployService: DeployService
  ) {}

  @Get('/:companyId')
  @ApiOperation({
    summary: 'Get all company websites with pagination and optional URL',
  })
  @IsAuthAdmin()
  async getAllWebistes(
    @Query() query: GetAllWebsitesDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.websiteService.getWebsites.bind(this.websiteService),
      param.companyId
    );
    return wrapper(query);
  }

  @Get('/:companyId/:websiteId')
  @ApiOperation({ summary: 'Retrieve website by Id' })
  async getWebsiteById(
    @Param() params: CompanyWebsiteDto,
    @Req() request: Request
  ) {
    const origin = request.headers.origin;
    const wrapper = await this.databaseService.wrapSwitch(
      this.websiteService.getWebsiteById.bind(this.websiteService),
      params.companyId
    );

    console.log(origin, 'Origina');
    const websiteId =
      params.websiteId > 0
        ? params.websiteId
        : origin?.includes('localhost') || origin?.includes('127.0.0.1')
          ? (await Website.findOne())?.id
          : (
              await Website.findOne({
                where: { url: origin },
              })
            )?.id;

    return wrapper(websiteId);
  }

  @Post('/create/:companyId')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Create website' })
  @UseInterceptors(FileInterceptor('faviconImage'))
  @ApiQuery(apiQuery.facilityIds)
  @IsAuthAdmin()
  async createWebsite(
    @Body() body: CreateCompanyWebsiteDTO,
    @Param() param: CompanyIdDto,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: false,
      })
    )
    faviconImage?: Express.Multer.File
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.websiteService.createWebsite.bind(this.websiteService),
      param.companyId
    );
    return wrapper(body, param.companyId, faviconImage);
  }

  @Patch('/:companyId/:websiteId')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'faviconImage', maxCount: 1 },
      { name: 'facilityLogo', maxCount: 1 },
      { name: 'landingLogo', maxCount: 1 },
    ])
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Update selected website' })
  @IsAuthAdmin()
  async updateWebsite(
    @Param() params: CompanyWebsiteDto,
    @Body() body: UpdateCompanyWebsiteDTO,
    @UploadedFiles(
      new ParseFilePipe({
        fileIsRequired: false,
      })
    )
    files?: {
      faviconImage?: Express.Multer.File[];
      facilityLogo?: Express.Multer.File[];
      landingLogo?: Express.Multer.File[];
    }
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.websiteService.updateWebsite.bind(this.websiteService),
      params.companyId
    );
    return wrapper(params.websiteId, body, files || {});
  }

  @Delete('/:companyId/:websiteId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Delete selected website' })
  async deleteWebsite(@Param() params: CompanyWebsiteDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.websiteService.deleteWebsite.bind(this.websiteService),
      params.companyId
    );
    return wrapper(params.websiteId);
  }

  @Post('/deploy/:companyId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Deploy to Azure' })
  async deploy(
    @Body() userDomain: CompanyWebsiteDeploy,
    @Param() params: CompanyIdDto
  ) {
    return this.websiteService.deployToAzure(userDomain.name, params.companyId);
  }

  @Post('/setWebsite/:companyId/:facilityId/:websiteId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Get or create facility website' })
  async setWebsite(@Param() params: FacilityWebsiteDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.websiteService.setFacilityWebsite.bind(this.websiteService),
      params.companyId
    );
    return wrapper(params.websiteId, params.facilityId);
  }
}
