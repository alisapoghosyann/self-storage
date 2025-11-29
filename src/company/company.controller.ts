import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiOperation } from '@nestjs/swagger';
import { CompanyService } from './company.service';
import { CreateCompanyDto, UpdateCompanyProfileDto } from './company.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileTypeValidationPipe } from '@/data-handler/pipes/type-validation.pipe';
import { CompanyIdDto } from '@/common';
import { AccessTokenGuard } from '@/auth/guards/access-token.guard';
import {
  IsAuthAdmin,
  IsAuthSuperAdmin,
} from '@/auth/decorators/auth.decorator';

@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Post()
  @IsAuthSuperAdmin()
  @ApiOperation({ summary: 'Create new company' })
  async registerCompany(@Body() payload: CreateCompanyDto) {
    return await this.companyService.registerNewCompany(payload.companyName);
  }

  @Get('currency/:companyId')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: 'Get company currency' })
  async getCurrentCompanyCurrency(@Param() params: CompanyIdDto) {
    return this.companyService.getCompanyCurrency(params.companyId);
  }

  @Delete('/:companyId')
  @IsAuthSuperAdmin()
  @ApiOperation({ summary: 'Delet selected company' })
  async deleteCompany(@Param() param: CompanyIdDto) {
    return this.companyService.delete(param.companyId);
  }

  @Get()
  @ApiOperation({ summary: 'Synchroniuze existing databases' })
  @IsAuthSuperAdmin()
  async synchronizeData() {
    return this.companyService.synchronize();
  }

  @Get('/:companyId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get company by id' })
  @IsAuthAdmin()
  async getCompanyData(@Param() params: CompanyIdDto) {
    return this.companyService.getCompanyById(params.companyId, false);
  }

  @Patch('/:companyId')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('companyImage'))
  @ApiOperation({ summary: 'Update company profile' })
  @IsAuthAdmin()
  async updateWebsite(
    @Param() params: CompanyIdDto,
    @Body() body: UpdateCompanyProfileDto,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: false,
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
    companyImage?: Express.Multer.File
  ) {
    return this.companyService.updateCompanyProfile(
      params.companyId,
      body.name,
      companyImage,
      body.removeCompanyLogo
    );
  }
}
