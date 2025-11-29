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
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { FeeService } from './fee.service';
import { DatabaseService } from '@/database/database.service';
import { Response } from 'express';
import { IsAuthAdmin } from '@/auth/decorators/auth.decorator';
import { apiQuery } from '@/common/constants';
import { GetAllWithNameDto } from '@/common/dtos/query.dto';
import { CompanyIdDto } from '@/common';
import { CreateFeeDto, EditFeeDto, FeeCompanyIdDto } from './fee.dto';

@ApiTags('Fee')
@Controller('fee')
export class FeeController {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly feeService: FeeService
  ) {}

  @Get('/:companyId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Retrieve all fee data' })
  async getAllUnitDimensions(
    @Query() query: GetAllWithNameDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.feeService.getAll.bind(this.feeService),
      param.companyId
    );
    return wrapper(query);
  }

  @Get('/:companyId/:feeId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Retrieve fee data by entered Id' })
  async getUnitDimensionsById(@Param() param: FeeCompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.feeService.get.bind(this.feeService),
      param.companyId
    );
    return wrapper(param.feeId);
  }

  @Post('/create/:companyId')
  @IsAuthAdmin()
  @ApiQuery(apiQuery.facilityIds)
  @ApiOperation({ summary: 'Modify fee data' })
  async createUnitDimensions(
    @Body() body: CreateFeeDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.feeService.create.bind(this.feeService),
      param.companyId
    );
    return wrapper(body);
  }

  @Patch('/:companyId/:feeId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Update fee by Id' })
  async updateFees(
    @Param() param: FeeCompanyIdDto,
    @Body() body: EditFeeDto,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.feeService.update.bind(this.feeService),
      param.companyId
    );

    const resp = await wrapper(param.feeId, body, res);
    return resp;
  }

  @Delete('/:companyId/:feeId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Delete fee by id' })
  async deleteUnitDimensions(
    @Param() param: FeeCompanyIdDto,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.feeService.delete.bind(this.feeService),
      param.companyId
    );
    return wrapper(param.feeId, res);
  }
}
