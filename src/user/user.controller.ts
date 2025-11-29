import { SeederService } from '@/seeders/auth-seeder.service';
import { DatabaseService } from './../database/database.service';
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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiConsumes, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { UserService } from './user.service';
import {
  ChangeCompanyAdminDto,
  ChangePortalUserDto,
  InitiatePortalUserDto,
  ToggleUserStatusDto,
} from './dtos/portal-user.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileSizeValidationPipe } from '@/data-handler/pipes/size-validation.pipe';
import { FileTypeValidationPipe } from '@/data-handler/pipes/type-validation.pipe';
import { CreateCompanyAdminDto } from './dtos/company-admin.dto';
import { UserCompanyService } from './user-company.service';
import {
  CompanyIdDto,
  NotRequiredUserAndCompanyIdDto,
  UserAndCompanyIdDto,
  UserIdParamDto,
} from './dtos/param.dto';
import { StagesEnum } from '@/common';
import { UserPerm } from '@/permission/constants';
import { PermissionCheck } from '@/permission/decorators/permission.decorator';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import {
  IsAuth,
  IsAuthAdmin,
  IsAuthSuperAdmin,
  IsAuthWithPerm,
} from '@/auth/decorators/auth.decorator';
import { apiQuery } from '@/common/constants';
import { GetAllWithNameDto } from '@/common/dtos/query.dto';
import { EmailDto } from '@/auth/auth.dto';

@Controller('user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly databaseService: DatabaseService,
    private readonly seederService: SeederService,
    private readonly userCompanyService: UserCompanyService
  ) {}

  @Get('/all/:companyId')
  @ApiOperation({ summary: 'Get All Users' })
  @IsAuth()
  async getUsers(
    @Param() param: CompanyIdDto,
    @Query() query: GetAllWithNameDto,
    @Req() req: any
  ) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.userService.getUsers.bind(this.userService)
    );

    return wrapped(
      param.companyId,
      req.user as IRequestUser,
      query.name,
      query.facilityIds,
      query.page,
      query.pageSize
    );
  }

  @Post('/create')
  @ApiOperation({ summary: 'Add a new user to the company' })
  @IsAuthWithPerm()
  @ApiQuery(apiQuery.facilityIds)
  @PermissionCheck({
    name: UserPerm.CREATE,
    facilityByModels: false,
  })
  async createForCompany(@Body() body: InitiatePortalUserDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.userService.sendInvitationToUser.bind(this.userService)
    );

    return wrapped(body);
  }

  @Get('/checkEmail/:companyId')
  @IsAuth()
  async checkEmail(@Param() param: CompanyIdDto, @Query() query: EmailDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.userService.checkEmail.bind(this.userService)
    );

    return wrapped(query.email, param.companyId);
  }

  @Post('/createAdmin/:companyId')
  @ApiOperation({ summary: 'Create a Company Admin' })
  @IsAuthSuperAdmin()
  async createCompanyAdmin(
    @Body() body: CreateCompanyAdminDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.userCompanyService.createCompanyAdmin.bind(this.userService)
    );
    const result = await wrapped(body, param.companyId);
    return result;
  }

  @Get('/:userId/:companyId')
  @ApiOperation({ summary: 'Retrieve User by ID' })
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UserPerm.VIEW,
    facilityByModels: true,
    stage: StagesEnum.USER,
  })
  async getUser(
    @Req() req: any,
    @Param() param: NotRequiredUserAndCompanyIdDto
  ) {
    const userId = param.userId || req.user.userId;

    const wrapped = await this.databaseService.wrapSwitch(
      this.userService.getCompanyUserById.bind(this.userService),
      param.companyId
    );

    return wrapped(userId);
  }

  @Patch('/:companyId/:userId/')
  @ApiOperation({ summary: 'Update User by ID' })
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UserPerm.EDIT,
    facilityByModels: true,
    stage: StagesEnum.USER,
  })
  async editUser(
    @Body() updateUserDto: ChangePortalUserDto,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [
          new FileSizeValidationPipe(),
          new FileTypeValidationPipe({
            allowedMimeTypes: [
              'image/jpeg',
              'image/png',
              'image/svg',
              'image/webp',
            ],
          }),
        ],
      })
    )
    image: Express.Multer.File,
    @Req() req: any,
    @Param() param: NotRequiredUserAndCompanyIdDto
  ) {
    const userId = param?.userId || req.user.userId;
    const wrapped = await this.databaseService.wrapSwitch(
      this.userService.updateUserData.bind(this.userService)
    );

    return wrapped(userId, updateUserDto, req.user, image);
  }

  @Delete('/:userId')
  @ApiOperation({ summary: 'Soft Delete User by ID' })
  @IsAuthSuperAdmin()
  async softDeleteUser(@Param() param: UserIdParamDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.userService.deleteUser.bind(this.userService)
    );

    return wrapped(param.userId);
  }

  @Patch('/:userId/:companyId/status')
  @ApiOperation({
    summary: 'Modify user account status in a company by their User ID',
  })
  @IsAuthSuperAdmin()
  async toggleUserStatus(
    @Param() param: UserAndCompanyIdDto,
    @Body() toggleUserStatusDto: ToggleUserStatusDto
  ) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.userService.toggleUserStatusInCompany.bind(this.userService),
      param.companyId
    );

    return wrapped(param.userId, toggleUserStatusDto);
  }

  @Post('/resendInvite')
  @ApiOperation({ summary: 'Resend Invite' })
  @IsAuthAdmin()
  async resendInvite(@Query() query: EmailDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.userService.sendInvitationToUser.bind(this.userService)
    );

    const result = await wrapped(query);
    return result;
  }

  @Patch('/company/:userId/:companyId')
  @ApiOperation({ summary: 'Change User Admin Status in Company' })
  @IsAuthSuperAdmin()
  async changeUserCompanyStatus(
    @Param() param: UserAndCompanyIdDto,
    @Body() payload: ChangeCompanyAdminDto
  ) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.userCompanyService.changeCompanyAdmin.bind(this.userService)
    );

    return wrapped(param.userId, payload);
  }

  @Delete('/company/:userId/:companyId')
  @ApiOperation({ summary: 'Remove user from entered company' })
  @IsAuthWithPerm()
  @PermissionCheck({
    name: UserPerm.DELETE,
    facilityByModels: true,
    stage: StagesEnum.USER,
  })
  async removeUserFromCompany(@Param() param: UserAndCompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.userService.removeUserFromCompany.bind(this.userService)
    );

    return wrapped(param.userId, param.companyId);
  }

  @Post('/seed/:userId/:companyId')
  @ApiOperation({ summary: 'Seed company users' })
  @IsAuthSuperAdmin()
  async setUsersPermissions(@Param() param: UserAndCompanyIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.seederService.seedCompanyUsers.bind(this.userService),
      param.companyId
    );

    return wrapped(param.userId);
  }
}
