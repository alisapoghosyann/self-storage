import { DatabaseService } from '@/database/database.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import {
  ApiQuery,
  ApiOperation,
  ApiBearerAuth,
  ApiTags,
} from '@nestjs/swagger';
import { PricingService } from './pricing.service';
import { CreatePricingDto, UpdatePricingDto } from './dtos/pricing.dto';
import { apiOp } from './constants';
import { GetAllPricingQueryDto } from './dtos/query.dto';
import { PricingIdParamDto } from './dtos/params.dto';
import { AccessTokenGuard } from '@/auth/guards/access-token.guard';
import { PricingPerm } from '@/permission/constants';
import { PermissionGuard } from '@/auth/guards/permission.guard';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { Response } from 'express';
import { CompanyIdDto } from '@/common';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { apiQuery, StagesEnum } from '@/common/constants';

@ApiTags('Pricing')
@Controller('pricing')
export class PricingController {
  constructor(
    private readonly pricingService: PricingService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @ApiOperation(apiOp.getAllPricing)
  async getAllPricing(
    @Query() query: GetAllPricingQueryDto,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.pricingService.getPricing.bind(this.pricingService),
      param.companyId
    );
    return wrapper(param.companyId, req.user as IRequestUser, query);
  }

  @Get('/:companyId/:pricingId')
  @ApiOperation(apiOp.getPricingById)
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, PermissionGuard)
  @PermissionCheck({
    name: PricingPerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.PRICING,
  })
  async getPricingById(@Param() param: PricingIdParamDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.pricingService.getPricingById.bind(this.pricingService),
      param.companyId
    );
    return wrapper(param.pricingId);
  }

  @Post('/create/:companyId')
  @ApiOperation(apiOp.createPricing)
  @ApiQuery(apiQuery.facilityIds)
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, PermissionGuard)
  @PermissionCheck({
    name: PricingPerm.CREATE,
    facilityByModels: false,
  })
  async createPricing(
    @Body() body: CreatePricingDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.pricingService.createPricing.bind(this.pricingService),
      param.companyId
    );
    return wrapper(body);
  }

  @Patch('/:companyId/:pricingId')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, PermissionGuard)
  @PermissionCheck({
    name: PricingPerm.EDIT,
    facilityByModels: true,
    stage: StagesEnum.PRICING,
  })
  @ApiOperation(apiOp.editPricing)
  async updatePricing(
    @Param() param: PricingIdParamDto,
    @Body() body: UpdatePricingDto,
    @Req() req: Request,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.pricingService.updatePricing.bind(this.pricingService),
      param.companyId
    );
    return wrapper(
      param.pricingId,
      body,
      req.user as IRequestUser,
      param.companyId,
      res
    );
  }

  @Delete('/:companyId/:pricingId')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, PermissionGuard)
  @PermissionCheck({
    name: PricingPerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.PRICING,
  })
  @ApiOperation(apiOp.deletePricing)
  async deletePricing(@Param() param: PricingIdParamDto, @Res() res: Response) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.pricingService.deletePricing.bind(this.pricingService),
      param.companyId
    );
    return wrapper(param.pricingId, res);
  }
}
