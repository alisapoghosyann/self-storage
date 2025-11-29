import { DatabaseService } from '@/database/database.service';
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
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiQuery, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { PackageService } from './package.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { StagesEnum } from '@/common';
import { PackagePerm } from '@/permission/constants';
import { CompanyIdDto } from '@/common';
import { Request } from 'express';
import { IsAuth, IsAuthWithPerm } from '@/auth/decorators/auth.decorator';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { apiQuery } from '@/common/constants';
import { GetAllWithNameDto } from '@/common/dtos/query.dto';
import {
  CreatePackageDto,
  PackageIdDto,
  UpdatePackageDto,
} from './package.dto';

@Controller('package')
export class PackageController {
  constructor(
    private readonly packageService: PackageService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId')
  @ApiOperation({ summary: 'Get all packages' })
  @IsAuth()
  async getAllPackages(
    @Query() query: GetAllWithNameDto,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.packageService.getPackages.bind(this.packageService),
      param.companyId
    );
    return wrapper(param.companyId, req.user as IRequestUser, query);
  }

  @Get('/:companyId/:packageId')
  @ApiOperation({ summary: 'Get package by Id' })
  @IsAuthWithPerm()
  @PermissionCheck({
    name: PackagePerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.PACKAGE,
  })
  @ApiQuery(apiQuery.facilityIds)
  async getPackageById(@Param() params: PackageIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.packageService.getPackageById.bind(this.packageService),
      params.companyId
    );
    return wrapper(params.packageId);
  }

  @Post('/create/:companyId')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Create new package' })
  @UseInterceptors(FileInterceptor('packageImage'))
  @IsAuthWithPerm()
  @PermissionCheck({
    name: PackagePerm.CREATE,
    facilityByModels: false,
  })
  @ApiQuery(apiQuery.facilityIds)
  async createPackage(
    @Body() payload: CreatePackageDto,
    @Param() param: CompanyIdDto,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [],
      })
    )
    packageImage?: Express.Multer.File
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.packageService.createPackage.bind(this.packageService),
      param.companyId
    );
    return wrapper(payload, packageImage);
  }

  @Patch('/:companyId/:packageId')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Edit selected package' })
  @UseInterceptors(FileInterceptor('packageImage'))
  @IsAuthWithPerm()
  @PermissionCheck({
    name: PackagePerm.EDIT,
    facilityByModels: true,
    stage: StagesEnum.PACKAGE,
  })
  async updatePackage(
    @Param() params: PackageIdDto,
    @Body() body: UpdatePackageDto,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: false,
      })
    )
    packageImage?: Express.Multer.File
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.packageService.updatePackage.bind(this.packageService),
      params.companyId
    );

    return wrapper(params.packageId, body, packageImage);
  }

  @Delete('/:companyId/:packageId')
  @ApiOperation({ summary: 'Delete selected package' })
  @IsAuthWithPerm()
  @PermissionCheck({
    name: PackagePerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.PACKAGE,
  })
  async deletePackage(@Param() params: PackageIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.packageService.deletePackage.bind(this.packageService),
      params.companyId
    );
    return wrapper(params.packageId);
  }
}
