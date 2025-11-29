import { DatabaseService } from '@/database/database.service';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';
import { FacilityService } from './facility.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { InitiateFacilityDto, UpdateFacilityDto } from './dtos/facility.dto';
import { apiOp } from './constants';
import {
  AddressAutoCompleteQueryDto,
  GetAllFacilitiesQueryDto,
} from './dtos/query.dto';
import { AccessTokenGuard } from '@/auth/guards/access-token.guard';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { AddressService } from './address.service';
import { CompanyIdDto } from '@/common';
import { IsAuth, IsAuthAdmin } from '@/auth/decorators/auth.decorator';
import { Request } from 'express';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { CompanyAndFacilityIdDto } from '@/common/dtos';
import { apiQuery } from '@/common/constants';

@Controller('facilities')
export class FacilityController {
  constructor(
    private readonly facilityService: FacilityService,
    private readonly databaseService: DatabaseService,
    private readonly addressService: AddressService
  ) {}

  @Get('autocomplete')
  @ApiOperation({ summary: 'Autocomplete an address' })
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  async autocompleteAddress(@Query() query: AddressAutoCompleteQueryDto) {
    return this.addressService.autocompleteAddress(query.query);
  }

  @Post('/create/:companyId')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'websiteLogo', maxCount: 1 },
      { name: 'facilityLogo', maxCount: 1 },
    ])
  )
  @IsAuthAdmin()
  @ApiConsumes('multipart/form-data')
  @ApiQuery(apiQuery.facilityIds)
  @ApiOperation(apiOp.createFacility)
  async createFacility(
    @Param() param: CompanyIdDto,
    @Body() body: InitiateFacilityDto,
    @UploadedFiles(
      new ParseFilePipe({
        fileIsRequired: false,
      })
    )
    files?: {
      websiteLogo?: Express.Multer.File[];
      facilityLogo?: Express.Multer.File[];
    }
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.facilityService.createFacility.bind(this.facilityService),
      param.companyId
    );

    return wrapper(body, files?.websiteLogo?.[0], files?.facilityLogo?.[0]);
  }

  @Get('/:companyId')
  @IsAuth()
  @ApiOperation(apiOp.getAllFacilities)
  async getAllFacilities(
    @Req() req: Request,
    @Query() query: GetAllFacilitiesQueryDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.facilityService.getAllFacilities.bind(this.facilityService),
      param.companyId
    );

    return wrapper(
      query.page,
      query.pageSize,
      (req.user as IRequestUser).userId,
      param.companyId,
      query.IsAllData,
      query.name
    );
  }

  @Get('/:companyId/:facilityId')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @ApiOperation(apiOp.getFacilityByName)
  async getFacilityByName(@Param() param: CompanyAndFacilityIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.facilityService.getFacilityById.bind(this.facilityService),
      param.companyId
    );
    return wrapper(param.facilityId);
  }

  @Delete('/:companyId/:facilityId')
  @IsAuthAdmin()
  @ApiOperation(apiOp.deleteFacilityByName)
  async deleteFacility(@Param() param: CompanyAndFacilityIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.facilityService.deleteFacilityById.bind(this.facilityService),
      param.companyId
    );
    return wrapper(param.facilityId);
  }

  @Patch('/:companyId/:facilityId')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'websiteLogo', maxCount: 1 },
      { name: 'facilityLogo', maxCount: 1 },
    ])
  )
  @IsAuthAdmin()
  @ApiConsumes('multipart/form-data')
  @ApiOperation(apiOp.updateFacilityByName)
  async updateFacility(
    @Param() param: CompanyAndFacilityIdDto,
    @Body() body: UpdateFacilityDto,
    @UploadedFiles(
      new ParseFilePipe({
        fileIsRequired: false,
      })
    )
    files: {
      websiteLogo?: Express.Multer.File[];
      facilityLogo?: Express.Multer.File[];
    }
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.facilityService.updateFacilityById.bind(this.facilityService),
      param.companyId
    );

    return wrapper(
      param.facilityId,
      body,
      param.companyId,
      files.websiteLogo?.[0],
      files.facilityLogo?.[0]
    );
  }
}
