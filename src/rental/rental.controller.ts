import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiQuery } from '@nestjs/swagger';
import {
  CreateRentalMerchandiseDto,
  GetUnitPriceUntilMonthDto,
} from './dtos/unit_merchandise.dto';
import { DatabaseService } from '@/database/database.service';
import { RentalService } from './rental.service';
import {
  CreateRentalInsurance,
  CreateRentalVehiclesDto,
} from './dtos/stored_vehicles.dto';
import {
  GetAllFilteredUnitsQuery,
  GetAllRentalsDto,
  GetRentalInvoicesQueryDto,
} from './dtos/query.dto';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { StagesEnum } from '@/common';
import { RentalPerm } from '@/permission/constants';
import { CompanyIdDto } from '@/common';
import { Request } from 'express';
import {
  IsAuth,
  IsAuthAdmin,
  IsAuthWithPerm,
} from '@/auth/decorators/auth.decorator';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { RentalCompanyIdDto } from './dtos';
import { GetAllQueryDto } from '@/common/dtos/query.dto';
import { RentalInvoiceService } from './rental_invoice.service';
import { apiQuery } from '@/common/constants';
import { CreateRentalDto } from './rental.dto';

@Controller('rental')
export class RentalController {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly rentalService: RentalService,
    private readonly rentalInvoiceService: RentalInvoiceService
  ) {}

  @Get('/:companyId')
  @IsAuth()
  @ApiOperation({ summary: 'Get all reservations' })
  async getRentals(
    @Query() query: GetAllRentalsDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.getRentals.bind(this.rentalService),
      param.companyId
    );
    return wrapper(query);
  }

  @Post(':companyId')
  @IsAuthWithPerm()
  @ApiQuery(apiQuery.facilityIds)
  @PermissionCheck({
    name: RentalPerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.RENTAL,
  })
  @ApiOperation({ summary: 'Create new reservation' })
  async create(
    @Body() payload: CreateRentalDto,
    @Param() { companyId }: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.create.bind(this.rentalService),
      companyId
    );
    return wrapper(payload);
  }

  @Get('/invoices/:companyId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Get all rentals invocies' })
  async getRentalInvocies(
    @Param() { companyId }: CompanyIdDto,
    @Query() query: GetRentalInvoicesQueryDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalInvoiceService.getRentalInvoices.bind(
        this.rentalInvoiceService
      ),
      companyId
    );

    return wrapper(query);
  }

  @Get('/filtered/:companyId')
  @IsAuth()
  @ApiOperation({ summary: 'Get rental packages with filters' })
  async getPackageUnits(
    @Query() query: GetAllFilteredUnitsQuery,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.getPackagesWithFilters.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.companyId, req.user as IRequestUser, query);
  }

  @Post('/merchandise/:companyId')
  @ApiOperation({ summary: 'Change rental merchandise step' })
  @IsAuth()
  async createMerchandise(
    @Body() body: CreateRentalMerchandiseDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.changeRentalMerchantStep.bind(this.rentalService),
      param.companyId
    );
    return wrapper(body);
  }

  @Post('/vehicles/:companyId')
  @ApiOperation({ summary: 'Change lien holders and vehicles' })
  @IsAuth()
  async updateLienHoldersAndVehicles(
    @Body() body: CreateRentalVehiclesDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.changeLienHoldersAndVehicles.bind(this.rentalService),
      param.companyId
    );
    return wrapper(body);
  }

  @Post('/insurance/:companyId')
  @ApiOperation({ summary: 'Update rental insurance' })
  @IsAuth()
  async updateRentalInsurance(
    @Body() body: CreateRentalInsurance,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.updateRentalInsurance.bind(this.rentalService),
      param.companyId
    );
    return wrapper(body);
  }

  @Post('/unitPrice/:companyId')
  @ApiOperation({ summary: 'Get unit price until month' })
  @IsAuth()
  async getUnitPriceUntilMonth(
    @Body() body: GetUnitPriceUntilMonthDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalInvoiceService.getUnitPriceUntilMonth.bind(
        this.rentalInvoiceService
      ),
      param.companyId
    );
    return wrapper(body);
  }

  @Get('/full/:companyId/:rentalId')
  @IsAuth()
  @ApiOperation({ summary: 'Get selected rental full data' })
  async getReservationData(@Param() param: RentalCompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.getRentalFullData.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.rentalId);
  }

  @Get('/checkAvailability/:companyId/:rentalId')
  @IsAuth()
  @ApiOperation({ summary: 'Check rental availability' })
  async checkAvailability(@Param() param: RentalCompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.checkAvailability.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.rentalId);
  }

  @Get('/total/:companyId/:rentalId')
  @IsAuth()
  @ApiOperation({ summary: 'Get reservation total count' })
  async getReservationTotal(@Param() param: RentalCompanyIdDto) {
    const resTotal = await (
      await this.databaseService.wrapSwitch(
        this.rentalInvoiceService.getReservationTotal.bind(
          this.rentalInvoiceService
        ),
        param.companyId
      )
    )(param.rentalId);

    return resTotal;
  }

  @Get('/full/:companyId')
  @IsAuth()
  @ApiOperation({ summary: 'Get all reservation full data' })
  async getReservationsData(
    @Query() query: GetAllQueryDto,
    @Param() param: CompanyIdDto,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.getRentalsFullData.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.companyId, req.user as IRequestUser, query);
  }

  @Delete('/:companyId/:rentalId')
  @IsAuth()
  @ApiOperation({ summary: 'Delete selected reservation' })
  @PermissionCheck({
    name: RentalPerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.RENTAL,
  })
  async deleteReservation(
    @Param() param: RentalCompanyIdDto,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.deleteRental.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.rentalId, res);
  }
}
