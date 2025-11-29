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
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { UnitService } from './unit.service';
import { DatabaseService } from '@/database/database.service';
import { GetAllUnitSizesQueryDto } from './dtos/query.dto';
import { UnitDimensionsParamDto } from './dtos/param.dto';
import { apiOp } from './constants';
import { UnitDimensionsPerm } from '@/permission/constants';
import { DimensionsService } from './unit_dimension.service';
import {
  CreateUnitDimensionsDto,
  UpdateUnitDimensionsDto,
} from './dtos/dimension.dto';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { Request, Response } from 'express';
import { CompanyIdDto, StagesEnum } from '@/common';
import { IsAuth, IsAuthWithPerm } from '@/auth/decorators/auth.decorator';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { apiQuery } from '@/common/constants';

@ApiTags('Unit Dimensions')
@Controller('unit-dimensions')
export class UnitDimensionsController {
  constructor(
    private readonly unitService: UnitService,
    private readonly databaseService: DatabaseService,
    private readonly dimensionsService: DimensionsService
  ) {}

  @Get('/:companyId')
  @IsAuth()
  @ApiOperation(apiOp.getUnitDimensions)
  async getAllUnitDimensions(
    @Query() query: GetAllUnitSizesQueryDto,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.dimensionsService.getDimensions.bind(this.unitService),
      param.companyId
    );
    return wrapper(param.companyId, req.user as IRequestUser, query);
  }

  @Get('/:companyId/:unitDimensionsId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitDimensionsPerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.UNIT_DIMENSIONS,
  })
  @ApiOperation(apiOp.getUnitDimensionsById)
  async getUnitDimensionsById(@Param() param: UnitDimensionsParamDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.dimensionsService.getDimensionsById.bind(this.unitService),
      param.companyId
    );
    return wrapper(param.unitDimensionsId);
  }

  @Post('/create/:companyId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitDimensionsPerm.CREATE,
    facilityByModels: false,
  })
  @ApiQuery(apiQuery.facilityIds)
  @ApiOperation(apiOp.createUnitDimensions)
  async createUnitDimensions(
    @Body() body: CreateUnitDimensionsDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.dimensionsService.createDimensions.bind(this.unitService),
      param.companyId
    );
    return wrapper(body);
  }

  @Patch('/:companyId/:unitDimensionsId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitDimensionsPerm.EDIT,
    facilityByModels: true,
    stage: StagesEnum.UNIT_DIMENSIONS,
  })
  @ApiOperation(apiOp.updateUnitDimensions)
  async updateUnitDimensions(
    @Param() param: UnitDimensionsParamDto,
    @Body() body: UpdateUnitDimensionsDto,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.dimensionsService.updateUnitDimensions.bind(this.unitService),
      param.companyId
    );

    const resp = await wrapper(param.unitDimensionsId, body, res);
    return resp;
  }

  @Delete('/:companyId/:unitDimensionsId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitDimensionsPerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.UNIT_DIMENSIONS,
  })
  @ApiOperation(apiOp.deleteUnitDimensions)
  async deleteUnitDimensions(
    @Param() param: UnitDimensionsParamDto,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.dimensionsService.deleteUnitDimensions.bind(this.unitService),
      param.companyId
    );
    return wrapper(param.unitDimensionsId, res);
  }
}
