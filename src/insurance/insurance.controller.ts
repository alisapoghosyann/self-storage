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
import { InsuranceService } from './insurance.service';
import { DatabaseService } from '@/database/database.service';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { InsurancePerm } from '@/permission/constants';
import { Response, Request } from 'express';
import { CompanyIdDto, StagesEnum } from '@/common';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import {
  IsAuth,
  IsAuthAdmin,
  IsAuthWithPerm,
} from '@/auth/decorators/auth.decorator';
import { apiQuery } from '@/common/constants';
import { CompanyAndFacilityIdDto } from '@/common/dtos';
import {
  CreateInsuranceDto,
  GetAllInsurancesQueryDto,
  InsuranceCompIdDto,
  UpdateInsuranceDto,
  UpdateSettingsDto,
} from './insurance.dto';

@ApiTags('Insurances')
@Controller('insurances')
export class InsuranceController {
  constructor(
    private readonly insuranceService: InsuranceService,
    private readonly databaseService: DatabaseService
  ) {}

  @Patch('/settings/:companyId/:facilityId')
  @ApiOperation({ summary: 'Change Insurance settings' })
  @IsAuthAdmin()
  async updateSettings(
    @Param() params: CompanyAndFacilityIdDto,
    @Body() body: UpdateSettingsDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.insuranceService.changeFacilityInsuranceSettings.bind(
        this.insuranceService
      ),
      params.companyId
    );
    return wrapper(params.facilityId, body);
  }

  @Get('/settings/:companyId/:facilityId')
  @ApiOperation({ summary: 'Get insurance settings' })
  @IsAuth()
  async getSettings(@Param() params: CompanyAndFacilityIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.insuranceService.getInsuranceSettings.bind(this.insuranceService),
      params.companyId
    );
    return wrapper(params.facilityId);
  }

  @Get('/:companyId')
  @ApiOperation({ summary: 'Get all insurances' })
  @IsAuth()
  async getAllInsurances(
    @Query() query: GetAllInsurancesQueryDto,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.insuranceService.getInsurances.bind(this.insuranceService),
      param.companyId
    );
    return wrapper(param.companyId, req.user as IRequestUser, query);
  }

  @Get('/:companyId/:insuranceId')
  @ApiOperation({ summary: 'Get insurance by Id' })
  @IsAuthWithPerm()
  @PermissionCheck({
    name: InsurancePerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.INSURANCE,
  })
  async getInsuranceById(@Param() params: InsuranceCompIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.insuranceService.getInsuranceById.bind(this.insuranceService),
      params.companyId
    );
    return wrapper(params.insuranceId);
  }

  @Post('/create/:companyId')
  @ApiOperation({ summary: 'Create insurance' })
  @ApiQuery(apiQuery.facilityIds)
  @IsAuthWithPerm()
  @PermissionCheck({
    name: InsurancePerm.CREATE,
    facilityByModels: false,
    stage: StagesEnum.INSURANCE,
  })
  async createInsurance(
    @Body() body: CreateInsuranceDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.insuranceService.createInsurance.bind(this.insuranceService),
      param.companyId
    );
    return wrapper(body);
  }

  @Patch('/:companyId/:insuranceId/')
  @ApiOperation({ summary: 'Update insurance' })
  @ApiQuery(apiQuery.facilityIds)
  @IsAuthWithPerm()
  @PermissionCheck({
    name: InsurancePerm.EDIT,
    facilityByModels: true,
    stage: StagesEnum.INSURANCE,
  })
  async updateInsurance(
    @Param() params: InsuranceCompIdDto,
    @Body() body: UpdateInsuranceDto,
    @Req() req: Request,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.insuranceService.updateInsurance.bind(this.insuranceService),
      params.companyId
    );
    return wrapper(params.insuranceId, body, res);
  }

  @Delete('/:companyId/:insuranceId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: InsurancePerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.INSURANCE,
  })
  @ApiOperation({ summary: 'Delete insurance' })
  async deleteInsurance(
    @Param() params: InsuranceCompIdDto,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.insuranceService.deleteInsurance.bind(this.insuranceService),
      params.companyId
    );
    return wrapper(params.insuranceId, res);
  }
}
