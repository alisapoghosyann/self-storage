import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { apiOp } from './constants';
import { TaxService } from './tax.service';
import { DatabaseService } from '@/database/database.service';
import { TaxAndCompIDParamDto } from './dtos/param.dto';
import { CreateTaxDto, EditTaxDto } from './dtos/tax.dto';
import { FacilityIdsQueryDto, GetAllTaxesQuery } from './dtos/query.dto';
import { CompanyIdDto } from '@/common';
import { IsAuthAdmin } from '@/auth/decorators/auth.decorator';
import { apiQuery } from '@/common/constants';

@ApiTags('Tax')
@Controller('tax')
export class TaxController {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly taxService: TaxService
  ) {}

  @Get('/unavailableRates/:companyId')
  @IsAuthAdmin()
  @ApiOperation(apiOp.getAllTaxs)
  async getAvailableRates(
    @Query() query: FacilityIdsQueryDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.taxService.getUnavailableRates.bind(this.taxService),
      param.companyId
    );
    return wrapper(query.facilityIds);
  }

  @Get('/:companyId')
  @IsAuthAdmin()
  @ApiOperation(apiOp.getAllTaxs)
  async getAllUnitDimensions(
    @Query() query: GetAllTaxesQuery,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.taxService.getAll.bind(this.taxService),
      param.companyId
    );
    return wrapper(query);
  }

  @Get('/:companyId/:taxId')
  @IsAuthAdmin()
  @ApiOperation(apiOp.getTaxById)
  async getUnitDimensionsById(@Param() param: TaxAndCompIDParamDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.taxService.get.bind(this.taxService),
      param.companyId
    );
    return wrapper(param.taxId);
  }

  @Post('/create/:companyId')
  @IsAuthAdmin()
  @ApiQuery(apiQuery.facilityIds)
  @ApiOperation(apiOp.createNewTax)
  async createUnitDimensions(
    @Body() body: CreateTaxDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.taxService.create.bind(this.taxService),
      param.companyId
    );
    return wrapper(body);
  }

  @Patch('/:companyId/:taxId')
  @IsAuthAdmin()
  @ApiOperation(apiOp.updateTaxById)
  async updateTaxes(
    @Param() param: TaxAndCompIDParamDto,
    @Body() body: EditTaxDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.taxService.update.bind(this.taxService),
      param.companyId
    );

    const resp = await wrapper(param.taxId, body);
    return resp;
  }

  @Delete('/:companyId/:taxId')
  @IsAuthAdmin()
  @ApiOperation(apiOp.deleteTaxById)
  async deleteUnitDimensions(@Param() param: TaxAndCompIDParamDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.taxService.delete.bind(this.taxService),
      param.companyId
    );
    return wrapper(param.taxId);
  }
}
