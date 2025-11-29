import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { TenantService } from './tenant.service';
import {
  ChangeTenantPassword,
  EditOrCreateTenantContactDto,
  EditOrCreateTenantDto,
  ForgotTenantPasswordDto,
  VerifyOtpDto,
} from './dtos/tenant.dto';
import { DatabaseService } from '@/database/database.service';
import { apiQuery, StagesEnum } from '@/common/constants';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  AddOrChangeVerificationDto,
  SendDocumentsDto,
  SendSignUrlDto,
  SendUploadUrlDto,
} from './dtos/verification.dto';
import { FileTypeValidationPipe } from '@/data-handler/pipes/type-validation.pipe';
import {
  PhoneNumbersQueryDto,
  TenantGetAllQueryDto,
  TenantSideAndFacilitiesQueryDto,
  TenantSideQueryDto,
  UploadHashQuery,
} from './dtos/query.dto';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { TenantPerm } from '@/permission/constants';
import { CompanyIdDto } from '@/common';
import { RefreshTokenGuard } from '@/auth/guards/refresh-token.guard';
import { Facility } from '@/facility/entities/facilities.entity';
import { Website } from '@/website/entities/website.entity';
import { FacilityWebsite } from '@/website/entities/facility_website.entity';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { IsAuth, IsAuthWithPerm } from '@/auth/decorators/auth.decorator';
import {
  OptTenantCompIdDto,
  TenantAndOptRentalId,
  TenantCompIdDto,
  TenantRentalIdDto,
} from './dtos/index.dto';
import { CreateTenantDto } from './tenant.dto';
import { Public } from '@/auth/decorators/public.decorator';

@ApiTags('Tenant')
@Controller('tenant')
export class TenantController {
  constructor(
    private readonly tenantService: TenantService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId')
  @ApiOperation({ summary: 'Retrieve all tenants' })
  @IsAuth()
  async getAll(
    @Param() param: CompanyIdDto,
    @Req() req: Request,
    @Query() query: TenantGetAllQueryDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.getAll.bind(this.tenantService),
      param.companyId
    );

    return wrapper(query, req.user as IRequestUser, param.companyId);
  }

  @Get('/phone/:companyId/:tenantId')
  @ApiOperation({ summary: 'Check the existence of phoneNumbers' })
  @IsAuth()
  async checkByPhone(
    @Param() param: OptTenantCompIdDto,
    @Query() query: PhoneNumbersQueryDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.checkExistenceByPhoneNumbers.bind(this.tenantService),
      param.companyId
    );

    return wrapper(query.phoneNumbers, param.tenantId);
  }

  @Get('/:companyId/:tenantId')
  @ApiOperation({ summary: 'Retrieve a tenant by ID' })
  @IsAuthWithPerm()
  @PermissionCheck({
    name: TenantPerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.TENANT,
  })
  async getById(@Param() param: TenantCompIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.getById.bind(this.tenantService),
      param.companyId
    );

    return wrapper(param.tenantId);
  }

  @Post('/create/:companyId/')
  @ApiOperation({ summary: 'Create a new tenant' })
  @IsAuthWithPerm()
  @ApiQuery(apiQuery.facilityIds)
  @PermissionCheck({
    name: TenantPerm.CREATE,
    facilityByModels: false,
  })
  async create(@Body() payload: CreateTenantDto, @Param() param: CompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.create.bind(this.tenantService),
      param.companyId
    );

    return wrapper(payload);
  }

  @Post('/createTenant/:companyId')
  @ApiOperation({ summary: 'Create a new tenant like user' })
  async createTenantLikeUser(
    @Body() payload: EditOrCreateTenantDto,
    @Param() param: CompanyIdDto,
    @Req() request: Request
  ) {
    const host = request.headers.host;

    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.createTenantOrGet.bind(this.tenantService),
      param.companyId
    );
    if (!payload.facilityId) {
      if (host?.includes('localhost') || host?.includes('127.0.0.1')) {
        payload.facilityId = (await Facility.findOne())?.id;
      } else {
        const facility = await Facility.findOne({
          include: [
            {
              model: FacilityWebsite,
              include: [
                {
                  where: { url: host },
                  model: Website,
                },
              ],
            },
          ],
        });
        payload.facilityId = facility?.id;
      }
    }
    return wrapper(payload, true, true);
  }

  @Post('/verifyOtp/:companyId')
  @ApiOperation({ summary: 'Verifiy One time pass' })
  async verifyOtp(@Body() payload: VerifyOtpDto, @Param() param: CompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.verifyOtp.bind(this.tenantService),
      param.companyId
    );

    return wrapper(payload);
  }

  @Post('/forgotPassword/:companyId')
  @ApiOperation({ summary: 'Send email for password reset' })
  async forgotPassword(
    @Body() payload: ForgotTenantPasswordDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.forgotTenantPassword.bind(this.tenantService),
      param.companyId
    );

    return wrapper(payload);
  }

  @Post('/changePassword/:companyId')
  @ApiOperation({ summary: 'Reset tenant password' })
  async changePassword(
    @Body() payload: ChangeTenantPassword,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.changeTenantPassword.bind(this.tenantService),
      param.companyId
    );

    return wrapper(payload);
  }

  @Post('/login/:companyId')
  @ApiOperation({ summary: 'Login' })
  async login(
    @Body() payload: ChangeTenantPassword,
    @Param() param: CompanyIdDto,
    @Res() res: Response
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.login.bind(this.tenantService),
      param.companyId
    );

    return wrapper(payload, res);
  }

  @Post('/refresh/:companyId')
  @UseGuards(RefreshTokenGuard)
  async refreshTokens(
    @Body() payload: ForgotTenantPasswordDto,
    @Param() param: CompanyIdDto,
    @Res() res: Response,
    @Req() req: Request
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.refreshTokens.bind(this.tenantService),
      param.companyId
    );

    if (!req.user?.refreshToken) {
      throw new BadRequestException('Token is invalid');
    }

    return wrapper(
      payload,
      (req.user as IRequestUser).refreshToken as string,
      res
    );
  }

  @Patch('/change/:companyId/:tenantId/:rentalId')
  @ApiOperation({ summary: 'Change tenant' })
  @IsAuthWithPerm()
  @PermissionCheck({
    name: TenantPerm.EDIT,
    facilityByModels: true,
    stage: StagesEnum.TENANT,
  })
  async updateTenant(
    @Body() payload: EditOrCreateTenantDto,
    @Param() param: TenantAndOptRentalId,
    @Query() query: TenantSideQueryDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.updateTenant.bind(this.tenantService),
      param.companyId
    );

    return wrapper(payload, param.tenantId, param.rentalId, query.isFromTenant);
  }

  @Post('/contacts/:companyId/:tenantId/:rentalId')
  @ApiOperation({ summary: 'Create or change contacts' })
  @ApiQuery(apiQuery.facilityIds)
  @IsAuthWithPerm()
  @PermissionCheck({
    name: TenantPerm.CREATE,
    facilityByModels: false,
  })
  async updateOrCreateContacts(
    @Body() payload: EditOrCreateTenantContactDto,
    @Param() param: TenantRentalIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.updateOrCreateContact.bind(this.tenantService),
      param.companyId
    );
    return wrapper(payload.contacts, param.rentalId);
  }

  @Post('/verify/:companyId/:tenantId')
  @ApiOperation({ summary: 'Add tenant verification' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('documents'))
  @ApiQuery(apiQuery.facilityIds)
  @IsAuthWithPerm()
  @PermissionCheck({
    name: TenantPerm.CREATE,
    facilityByModels: false,
  })
  async addOrChangeVerification(
    @Body() payload: AddOrChangeVerificationDto,
    @Param() param: TenantCompIdDto,
    @UploadedFiles(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [
          new FileTypeValidationPipe({
            allowedMimeTypes: ['application/pdf'],
          }),
        ],
      })
    )
    documents: Array<Express.Multer.File>
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.setTenantVerification.bind(this.tenantService),
      param.companyId
    );

    return wrapper(param.tenantId, payload, documents);
  }

  @Get('/verify/:companyId/:tenantId')
  @ApiOperation({ summary: 'Retrieve verification data for single tenant' })
  @IsAuthWithPerm()
  @PermissionCheck({
    name: TenantPerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.TENANT,
  })
  async getVerificationData(@Param() param: TenantCompIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.getVerificationData.bind(this.tenantService),
      param.companyId
    );

    return wrapper(param.tenantId);
  }

  @Get('documentData/:companyId/:tenantId')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: TenantPerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.TENANT,
  })
  @ApiOperation({ description: 'Get Upload url for tenant documents' })
  async getUploadLinkUrl(@Param() param: TenantCompIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.getUploadUrl.bind(this.tenantService),
      param.companyId
    );

    return wrapper(param.tenantId, param.companyId);
  }

  @Post('/documentData/:companyId')
  @ApiOperation({ summary: 'Upload documents by using hash from email' })
  @IsAuth()
  @ApiBody({ type: SendDocumentsDto })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('documents'))
  async uploadDocuments(
    @Param() param: CompanyIdDto,
    @Query() query: UploadHashQuery,
    @UploadedFiles(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [
          new FileTypeValidationPipe({
            allowedMimeTypes: ['application/pdf'],
          }),
        ],
      })
    )
    documents: Array<Express.Multer.File>
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.uploadDocumentsByHashData.bind(this.tenantService),
      param.companyId
    );

    return wrapper(query.uploadHash, documents);
  }

  @Post('/sendUrl/:companyId/:tenantId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send to entered tenant upload url' })
  @IsAuth()
  async sendUploadUrlToTenant(
    @Param() params: TenantCompIdDto,
    @Body() payload: SendUploadUrlDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.sendUploadUrl.bind(this.tenantService),
      params.companyId
    );

    return wrapper(params.tenantId, params.companyId, payload);
  }

  @Post('/sendSignUrl/:companyId/:tenantId/:rentalId')
  @IsAuth()
  @ApiOperation({ summary: 'Send to entered tenant sign url' })
  async sendSignUrlToTenant(
    @Param() params: TenantRentalIdDto,
    @Body() payload: SendSignUrlDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.sendSignUrl.bind(this.tenantService),
      params.companyId
    );

    return wrapper(params.tenantId, params.rentalId, payload);
  }

  @Get('/getSignUrl/:companyId/:tenantId/:rentalId')
  // @IsAuth()
  @Public()
  @ApiOperation({ summary: 'Create tenant verification document and send ' })
  async sendTenantVerification(@Param() params: TenantRentalIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.tenantService.createVerificationForTenantAndSend.bind(
        this.tenantService
      ),
      params.companyId
    );

    return wrapper(params.tenantId, params.rentalId);
  }
}
