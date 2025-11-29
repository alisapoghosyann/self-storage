import { Controller, Post, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { FacilitySeederService } from './facility-data-seeder.service';
import { DatabaseService } from '@/database/database.service';
import { SuperAdminGuard } from '@/auth/guards/super-admin.guard';
import { CompanyIdDto } from '@/common';
import { IsAuthSuperAdmin } from '@/auth/decorators/auth.decorator';

@ApiTags('Seeders')
@Controller('seeders')
export class SeederController {
  constructor(
    private readonly dataSeederService: FacilitySeederService,
    private readonly databaseService: DatabaseService
  ) {}

  @Post('/sizes/:companyId')
  @IsAuthSuperAdmin()
  async setUnitSizes(@Param() param: CompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.dataSeederService.seedUnitSizes.bind(this.dataSeederService),
      param.companyId
    );

    return wrapped();
  }

  @Post('/websites/:companyId')
  @IsAuthSuperAdmin()
  async seedWebsites(@Param() param: CompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.dataSeederService.seedWebsites.bind(this.dataSeederService),
      param.companyId
    );

    return wrapped();
  }

  @Post('/dimensions/:companyId')
  @IsAuthSuperAdmin()
  async setUnitDimensions(@Param() param: CompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.dataSeederService.seedUnitDimensions.bind(this.dataSeederService),
      param.companyId
    );

    return wrapped();
  }

  @Post('/insurances/:companyId')
  @IsAuthSuperAdmin()
  async setInsurances(@Param() param: CompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.dataSeederService.seedInsurances.bind(this.dataSeederService),
      param.companyId
    );

    return wrapped();
  }

  @Post('/pricing/:companyId')
  @IsAuthSuperAdmin()
  async setPricing(@Param() param: CompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.dataSeederService.seedPricing.bind(this.dataSeederService),
      param.companyId
    );

    return wrapped();
  }

  @Post('/merchandises/:companyId')
  @IsAuthSuperAdmin()
  async setMerchandises(@Param() param: CompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.dataSeederService.seedMerchandises.bind(this.dataSeederService),
      param.companyId
    );

    return wrapped();
  }

  @Post('/units/:companyId')
  @IsAuthSuperAdmin()
  async setUnits(@Param() param: CompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.dataSeederService.seedUnits.bind(this.dataSeederService),
      param.companyId
    );

    return wrapped();
  }

  @Post('/packages/:companyId')
  @IsAuthSuperAdmin()
  async setPackages(@Param() param: CompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.dataSeederService.seedPackages.bind(this.dataSeederService),
      param.companyId
    );

    return wrapped();
  }
}
