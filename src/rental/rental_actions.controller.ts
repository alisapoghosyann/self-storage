import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DatabaseService } from '@/database/database.service';
import {
  CancelRentalActionDto,
  ChangeMoveInDateDto,
  ChangeMoveOutDateDto,
  ChangeRentalStatusDto,
  ChangeUnitSelectionDto,
} from './dtos/rental_actions.dto';
import { RentalActionsService } from './rental_actions.service';
import { IsAuth } from '@/auth/decorators/auth.decorator';
import { RentalCompanyIdDto } from './dtos';

@ApiTags('Rental Actions')
@Controller('rental/actions')
export class RentalActionsController {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly rentalService: RentalActionsService
  ) {}

  @Post('/changeStatus/:companyId/:rentalId')
  @ApiOperation({ summary: 'Change rental status' })
  @IsAuth()
  async changeRentalStatus(
    @Body() body: ChangeRentalStatusDto,
    @Param() param: RentalCompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.changeRentalStatus.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.rentalId, body.status);
  }

  @Post('/cancelReservation/:companyId/:rentalId')
  @ApiOperation({ summary: 'Cancel Reservation' })
  @IsAuth()
  async cancelReservation(
    @Param() param: RentalCompanyIdDto,
    @Body() payload: CancelRentalActionDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.cancelReservation.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.rentalId, payload);
  }

  @Post('/changeMoveInDate/:companyId/:rentalId')
  @ApiOperation({ summary: 'Change move in date' })
  @IsAuth()
  async changeMoveInDate(
    @Param() param: RentalCompanyIdDto,
    @Body() body: ChangeMoveInDateDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.changeMoveInDate.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.rentalId, body.moveInDate);
  }

  @Post('/changeUnitSelection/:companyId/:rentalId')
  @ApiOperation({ summary: 'Change unit selection' })
  @IsAuth()
  async changeUnitSelection(
    @Param() param: RentalCompanyIdDto,
    @Body() body: ChangeUnitSelectionDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.changeUnitSelection.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.rentalId, body);
  }

  @Post('/changeMoveInDate/:companyId/:rentalId')
  @ApiOperation({ summary: 'Change move out date' })
  @IsAuth()
  async changeMoveOutDate(
    @Param() param: RentalCompanyIdDto,
    @Body() body: ChangeMoveOutDateDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.rentalService.changeMoveOutDate.bind(this.rentalService),
      param.companyId
    );
    return wrapper(param.rentalId, body.moveOutDate);
  }
}
