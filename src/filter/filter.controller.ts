import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  Query,
  Patch,
  Delete,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FilterService } from './filter.service';
import { DatabaseService } from '@/database/database.service';
import { AccessTokenGuard } from '@/auth/guards/access-token.guard';
import { Request, Response } from 'express';
import { CompanyIdDto } from '@/common';
import { IsAuthAdmin } from '@/auth/decorators/auth.decorator';
import {
  CreateFilterDto,
  FilterIdParamDto,
  GetAllFiltersQueryDto,
  UpdateFilterDto,
} from './filter.dto';

@ApiTags('Filters')
@Controller('filters')
export class FilterController {
  constructor(
    private readonly filterService: FilterService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId')
  @ApiOperation({ summary: 'Get All Filters' })
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  async getAllFilters(
    @Query() query: GetAllFiltersQueryDto,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.filterService.getFilters.bind(this.filterService),
      param.companyId
    );
    return wrapper(query);
  }

  @Get('/:companyId/:filterId')
  @ApiOperation({ summary: 'Get filter by Id' })
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  async getFilterById(@Param() params: FilterIdParamDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.filterService.getFilterById.bind(this.filterService),
      params.companyId
    );
    return wrapper(params.filterId);
  }

  @Post('/create/:companyId')
  @ApiOperation({ summary: 'Create new filter' })
  @IsAuthAdmin()
  async createFilter(
    @Body() body: CreateFilterDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.filterService.createFilter.bind(this.filterService),
      param.companyId
    );
    return wrapper(
      body.name,
      body.isRequired,
      body.allowMultipleChoice,
      body.options,
      body.facilityIds
    );
  }

  @Patch('/:companyId/:filterId')
  @ApiOperation({ summary: 'Edit filter by Id' })
  @IsAuthAdmin()
  async updateFilter(
    @Param() params: FilterIdParamDto,
    @Body() body: UpdateFilterDto,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.filterService.updateFilter.bind(this.filterService),
      params.companyId
    );
    return wrapper(params.filterId, body, res);
  }

  @Delete('/:companyId/:filterId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Delte filter by Id' })
  async deleteFilter(@Param() params: FilterIdParamDto, @Res() res: Response) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.filterService.deleteFilter.bind(this.filterService),
      params.companyId
    );
    return wrapper(params.filterId, res);
  }
}
