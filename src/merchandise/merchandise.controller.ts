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
  UploadedFile,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiConsumes } from '@nestjs/swagger';
import { MerchandiseService } from './merchandise.service';
import { DatabaseService } from '@/database/database.service';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { MerchandisePerm } from '@/permission/constants';
import { StagesEnum } from '@/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response, Request } from 'express';
import { CompanyIdDto } from '@/common';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { IsAuth, IsAuthWithPerm } from '@/auth/decorators/auth.decorator';
import { apiQuery } from '@/common/constants';
import { GetAllWithNameDto } from '@/common/dtos/query.dto';
import {
  CreateMerchandiseDto,
  MerchandiseCompanyIdDto,
  UpdateMerchandiseDto,
} from './merchandise.dto';

@ApiTags('Merchandises')
@Controller('merchandises')
export class MerchandiseController {
  constructor(
    private readonly merchandiseService: MerchandiseService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId')
  @ApiOperation({
    summary:
      'Get all Merchandises with pagination and optional name Merchandise',
  })
  @IsAuth()
  async getAllMerchandises(
    @Query() query: GetAllWithNameDto,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.merchandiseService.getMerchandises.bind(this.merchandiseService),
      param.companyId
    );
    return wrapper(param.companyId, req.user as IRequestUser, query);
  }

  @Get('/:companyId/:merchandiseId')
  @ApiOperation({ summary: 'Get merchandise by Id' })
  @IsAuthWithPerm()
  @ApiQuery(apiQuery.facilityIds)
  @PermissionCheck({
    name: MerchandisePerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.MERCHANDISE,
  })
  async getMerchandiseById(@Param() params: MerchandiseCompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.merchandiseService.getMerchandiseById.bind(this.merchandiseService),
      params.companyId
    );
    return wrapper(params.merchandiseId);
  }

  @Post('/create/:companyId')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Create Merchandise' })
  @UseInterceptors(FileInterceptor('merchandiseImage'))
  @ApiQuery(apiQuery.facilityIds)
  @IsAuthWithPerm()
  @PermissionCheck({
    name: MerchandisePerm.CREATE,
    facilityByModels: false,
  })
  async createMerchandise(
    @Body() body: CreateMerchandiseDto,
    @Param() param: CompanyIdDto,
    @UploadedFile()
    merchandiseImage: Express.Multer.File
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.merchandiseService.createMerchandise.bind(this.merchandiseService),
      param.companyId
    );
    return wrapper(body, merchandiseImage);
  }

  @Patch('/:companyId/:merchandiseId')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Update a Merchandises by Id' })
  @UseInterceptors(FileInterceptor('merchandiseImage'))
  @IsAuthWithPerm()
  @PermissionCheck({
    name: MerchandisePerm.EDIT,
    facilityByModels: true,
    stage: StagesEnum.MERCHANDISE,
  })
  async updateMerchandise(
    @Param() params: MerchandiseCompanyIdDto,
    @Body() body: UpdateMerchandiseDto,
    @Req() req: Request,
    @Res() res: Response,
    @UploadedFile()
    merchandiseImage?: Express.Multer.File
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.merchandiseService.updateMerchandise.bind(this.merchandiseService),
      params.companyId
    );
    return wrapper(
      params.merchandiseId,
      req.user as IRequestUser,
      body,
      params.companyId,
      res,
      merchandiseImage
    );
  }

  @Delete('/:companyId/:merchandiseId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: MerchandisePerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.MERCHANDISE,
  })
  @ApiOperation({ summary: 'Delete a merchandise by Id' })
  async deleteMerchandise(
    @Param() params: MerchandiseCompanyIdDto,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.merchandiseService.deleteMerchandise.bind(this.merchandiseService),
      params.companyId
    );
    return wrapper(params.merchandiseId, res);
  }
}
