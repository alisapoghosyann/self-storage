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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { UnitService } from './unit.service';

import { DatabaseService } from '@/database/database.service';
import { GetAllUnitSizesQueryDto } from './dtos/query.dto';
import { UnitSizeParamDto } from './dtos/param.dto';
import { apiOp } from './constants';
import { UnitSizePerm } from '@/permission/constants';
import { UnitSizeService } from './unit-size.service';
import { CreateUnitSizeDto, UpdateUnitSizeDto } from './dtos/unit-size.dto';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { CompanyIdDto } from '@/common';
import { Request } from 'express';
import { IsAuth, IsAuthWithPerm } from '@/auth/decorators/auth.decorator';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { apiQuery, StagesEnum } from '@/common/constants';

@ApiTags('Unit Sizes')
@Controller('unit-sizes')
export class UnitSizeController {
  constructor(
    private readonly unitService: UnitService,
    private readonly unitSizeService: UnitSizeService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId')
  @IsAuth()
  @ApiOperation(apiOp.getUnitSizes)
  async getAllUnitSizes(
    @Query() query: GetAllUnitSizesQueryDto,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitSizeService.getUnitSizes.bind(this.unitService),
      param.companyId
    );
    return wrapper(param.companyId, req.user as IRequestUser, query);
  }

  @Get('/:companyId/:unitSizeId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitSizePerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.UNIT_SIZE,
  })
  @ApiOperation(apiOp.getUnitSizeById)
  async getUnitSizeById(@Param() param: UnitSizeParamDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitSizeService.getUnitSizeById.bind(this.unitService),
      param.companyId
    );
    return wrapper(param.unitSizeId);
  }

  @Post('/create/:companyId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitSizePerm.CREATE,
    facilityByModels: false,
  })
  @ApiQuery(apiQuery.facilityIds)
  @ApiOperation(apiOp.createUnitSize)
  async createUnitSize(
    @Body() body: CreateUnitSizeDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitSizeService.createUnitSize.bind(this.unitService),
      param.companyId
    );
    return wrapper(body);
  }

  @Patch('/:companyId/:unitSizeId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitSizePerm.EDIT,
    facilityByModels: true,
    stage: StagesEnum.UNIT_SIZE,
  })
  @ApiOperation(apiOp.updateUnitSize)
  async updateUnitSize(
    @Param() param: UnitSizeParamDto,
    @Body() body: UpdateUnitSizeDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitSizeService.updateUnitSize.bind(this.unitService),
      param.companyId
    );
    return wrapper(
      param.unitSizeId,
      body,
      req.user as IRequestUser,
      param.companyId
    );
  }

  @Delete('/:companyId/:unitSizeId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UnitSizePerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.UNIT_SIZE,
  })
  @ApiOperation(apiOp.deleteUnitSize)
  async deleteUnitSize(@Param() param: UnitSizeParamDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.unitSizeService.deleteUnitSize.bind(this.unitService),
      param.companyId
    );
    return wrapper(param.unitSizeId);
  }
}
