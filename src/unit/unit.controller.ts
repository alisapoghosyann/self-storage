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
import { CreateUnitDto, UpdateUnitDto } from './dtos/unit.dto';
import { DatabaseService } from '@/database/database.service';
import {
  FacilityIdQueryDto,
  GetAllFilteredUnits,
  GetAllUnitsQueryDto,
} from './dtos/query.dto';
import {
  CompanyIdAndPricingGroupParamDto,
  UnitIdParamDto,
} from './dtos/param.dto';
import { apiOp } from './constants';
import { UnitPerm } from '@/permission/constants';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { Request, Response } from 'express';
import { CompanyIdDto } from '@/common';
import { IsAuth, IsAuthWithPerm } from '@/auth/decorators/auth.decorator';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { apiQuery, StagesEnum } from '@/common/constants';

@ApiTags('Units')
@Controller('units')
export class UnitController {
  constructor(
    private readonly unitService: UnitService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/filterAndMaxPrice/:companyId')
  @IsAuth()
  @ApiOperation(apiOp.getAllUnits)
  async getFilterUnitData(
    @Query() query: FacilityIdQueryDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitService.getFilterAndMaxPriceData.bind(this.unitService),
      param.companyId
    );
    return wrapper(query);
  }

  @Get('/:companyId')
  @IsAuth()
  @ApiOperation(apiOp.getAllUnits)
  async getAllUnits(
    @Query() query: GetAllUnitsQueryDto,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitService.getUnit.bind(this.unitService),
      param.companyId
    );

    return wrapper(param.companyId, req.user as IRequestUser, query, false);
  }

  @Get('/websiteUnits/:companyId')
  @ApiOperation(apiOp.getAllUnits)
  async getWebsiteUnits(
    @Query() query: GetAllUnitsQueryDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitService.getWebsiteUnits.bind(this.unitService),
      param.companyId
    );

    return wrapper(param.companyId, query, false);
  }

  @Get('/filtered/:companyId/:pricingGroupId')
  @IsAuth()
  @ApiOperation(apiOp.getAllUnits)
  async getPackageUnits(
    @Query() query: GetAllFilteredUnits,
    @Param() param: CompanyIdAndPricingGroupParamDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitService.getFilteredUnits.bind(this.unitService),
      param.companyId
    );

    return wrapper(
      query.facilityId,
      query.unitSizeId,
      param.pricingGroupId,
      query.filters,
      query.dimensionId
    );
  }

  @Post('/create/:companyId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitPerm.CREATE,
    facilityByModels: false,
  })
  @ApiQuery(apiQuery.facilityIds)
  @ApiOperation(apiOp.createUnit)
  async createUnit(@Body() body: CreateUnitDto, @Param() param: CompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitService.createUnit.bind(this.unitService),
      param.companyId
    );
    return wrapper(body);
  }

  @Patch('/:companyId/:unitId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitPerm.EDIT,
    facilityByModels: true,
    stage: StagesEnum.UNIT,
  })
  @ApiOperation(apiOp.updateUnit)
  async updateUnit(
    @Param() param: UnitIdParamDto,
    @Body() body: UpdateUnitDto,
    @Req() req: Request,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitService.updateUnit.bind(this.unitService),
      param.companyId
    );
    return wrapper(param.unitId, body, req.user as IRequestUser, res);
  }

  @Delete('/:companyId/:unitId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitPerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.UNIT,
  })
  @ApiOperation(apiOp.deleteUnit)
  async deleteUnit(@Param() param: UnitIdParamDto, @Res() res: Response) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitService.deleteUnit.bind(this.unitService),
      param.companyId
    );
    return wrapper(param.unitId, res);
  }

  @Get('/:companyId/:unitId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitPerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.UNIT,
  })
  @ApiOperation(apiOp.getUnitById)
  async getUnitById(@Param() param: UnitIdParamDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitService.getUnitById.bind(this.unitService),
      param.companyId
    );
    return wrapper(param.unitId);
  }
}
