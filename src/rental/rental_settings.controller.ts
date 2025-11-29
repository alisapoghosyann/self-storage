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
import { DatabaseService } from '@/database/database.service';
import { RentalSettingsService } from './rental_settings.service';
import {
  CreateRentalSettingsDto,
  EditRentalSettingsDto,
} from './dtos/rental_settings.dto';
import { CompanyIdDto } from '@/common';
import { IsAuthAdmin } from '@/auth/decorators/auth.decorator';
import { RentalSettingsCompanyIdDto } from './dtos';
import { GetAllQueryDto } from '@/common/dtos/query.dto';
import { apiQuery } from '@/common/constants';

@ApiTags('Rental Settings')
@Controller('rental/settings')
export class RentalSettingsController {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly rentalSettingsService: RentalSettingsService
  ) {}

  @Get('/:companyId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Retrieve all rental settings' })
  async getAllUnitDimensions(
    @Query() query: GetAllQueryDto,
    @Param() { companyId }: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalSettingsService.getAll.bind(this.rentalSettingsService),
      companyId
    );
    return wrapper(query);
  }

  @Get('/:companyId/:rentalSettingsId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Get rental setting by Id' })
  async getUnitDimensionsById(
    @Param() { companyId, rentalSettingsId }: RentalSettingsCompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalSettingsService.get.bind(this.rentalSettingsService),
      companyId
    );
    return wrapper(rentalSettingsId);
  }

  @Post('/create/:companyId')
  @IsAuthAdmin()
  @ApiQuery(apiQuery.facilityIds)
  @ApiOperation({ summary: 'Create rental setting' })
  async createUnitDimensions(
    @Body() body: CreateRentalSettingsDto,
    @Param() { companyId }: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalSettingsService.create.bind(this.rentalSettingsService),
      companyId
    );
    return wrapper(body);
  }

  @Patch('/:companyId/:rentalSettingsId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Change selected rental setting' })
  async updateRentalSettings(
    @Param() param: RentalSettingsCompanyIdDto,
    @Body() body: EditRentalSettingsDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalSettingsService.update.bind(this.rentalSettingsService),
      param.companyId
    );

    const resp = await wrapper(param.rentalSettingsId, body);
    return resp;
  }

  @Delete('/:companyId/:rentalSettingsId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Delete selected rental setting' })
  async deleteUnitDimensions(@Param() param: RentalSettingsCompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalSettingsService.delete.bind(this.rentalSettingsService),
      param.companyId
    );
    return wrapper(param.rentalSettingsId);
  }
}
