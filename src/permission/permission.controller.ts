import { Query, Get, Controller, Param, Req } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { PermissionService } from './permission.service';
import { DatabaseService } from '@/database/database.service';
import { Request } from 'express';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { IsAuth } from '@/auth/decorators/auth.decorator';
import { CompanyAndFacilityIdDto, FacilityFilterQueryDto } from '@/common/dtos';
import { OptionalUserIdDto, UserIdDto } from '@/user/dtos';
import { GetAllWithNameDto } from '@/common/dtos/query.dto';

@Controller('permissions')
export class PermissionController {
  constructor(
    private readonly permissionService: PermissionService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get()
  @ApiOperation({ summary: 'Retrieve All Permissions' })
  @IsAuth()
  async getAllPermissions(@Query() query: GetAllWithNameDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.permissionService.getPermissions.bind(this.permissionService)
    );
    return wrapped(query);
  }

  @Get('/available/:userId')
  @IsAuth()
  @ApiOperation({
    summary: 'Retrieve all available Categories for Entered User',
  })
  async getUserAvailableCategories(
    @Param() params: OptionalUserIdDto,
    @Req() req: Request,
    @Query() { facilityIds }: FacilityFilterQueryDto
  ) {
    const userId = params.userId || (req.user as IRequestUser).userId;
    const wrapped = await this.databaseService.wrapSwitch(
      this.permissionService.getUserAvailableCategories.bind(
        this.permissionService
      )
    );
    return wrapped(userId, facilityIds);
  }

  @Get('/:userId')
  @IsAuth()
  @ApiOperation({ summary: 'Retrieve all Permissions for Entered User' })
  async getUserPermissions(@Param() { userId }: UserIdDto) {
    const wrapped = await this.databaseService.wrapSwitch(
      this.permissionService.getUserPermissions.bind(this.permissionService)
    );
    return wrapped(userId);
  }

  @Get('/checkPermissions/:companyId/:facilityId')
  @IsAuth()
  @ApiOperation({ summary: 'Check reservation permissions' })
  async checkReservationPermissions(
    @Param() { companyId, facilityId }: CompanyAndFacilityIdDto,
    @Req() req: Request
  ) {
    return this.permissionService.checkReservationPermissions(
      (req.user as IRequestUser).userId,
      companyId,
      facilityId
    );
  }
}
