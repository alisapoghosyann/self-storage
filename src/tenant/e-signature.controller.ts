import { DatabaseService } from '@/database/database.service';
import { ESignatureService } from './e-signature.service';
import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AccessTokenGuard } from '@/auth/guards/access-token.guard';
import { RentalCompanyIdDto } from '@/rental/dtos';

@ApiTags('ESign')
@Controller('ESign')
export class ESignatureController {
  constructor(
    private readonly eSignatureService: ESignatureService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId/:rentalId')
  @ApiOperation({ summary: 'Get verified document info' })
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  async getRentalVerifiedDoc(@Param() params: RentalCompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.eSignatureService.getRentalVerifiedDoc.bind(this.eSignatureService),
      params.companyId
    );

    return wrapper(params.rentalId);
  }
}
