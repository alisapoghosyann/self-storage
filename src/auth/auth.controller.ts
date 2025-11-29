import {
  Body,
  Controller,
  forwardRef,
  Get,
  Inject,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RefreshTokenGuard } from './guards/refresh-token.guard';
import { Request, Response } from 'express';
import { IRequestUser } from './interfaces/request-user.type';
import {
  EmailDto,
  EmailPassDto,
  HashDto,
  PasswordDto,
  ResetHashDto,
} from './auth.dto';
import { IsAuth } from './decorators/auth.decorator';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService
  ) {}

  @Get('/verify-token')
  @ApiOperation({ summary: 'Check existing token' })
  async checkAuthToken(@Query() { hash }: HashDto) {
    return this.authService.checkUserAuthToken(hash);
  }

  @Post('login')
  @ApiOperation({ summary: 'Sign in' })
  async login(@Body() body: EmailPassDto, @Res() res: Response) {
    return this.authService.login(body, res);
  }

  @Post('register')
  @ApiOperation({ summary: 'Sign up' })
  async register(@Body() body: PasswordDto, @Query() { hash }: HashDto) {
    return this.authService.registerNewUser(body, hash);
  }

  @Get('refresh')
  @ApiOperation({ summary: 'Get new access token' })
  @ApiBearerAuth()
  @UseGuards(RefreshTokenGuard)
  async refreshTokens(@Req() req: Request, @Res() res: Response) {
    const user = req.user as IRequestUser;
    const result = await this.authService.refreshTokens(
      user['userId'] as number,
      user['refreshToken'] as string,
      res
    );

    return res.status(200).json(result);
  }

  @Get('logout')
  @IsAuth()
  @ApiOperation({ summary: 'Logout' })
  async logout(@Req() req: Request) {
    return this.authService.logout((req.user as IRequestUser).userId);
  }

  @Post('forgot')
  @ApiOperation({ summary: 'Send email for password reset' })
  async forgotPassword(@Body() body: EmailDto) {
    return this.authService.forgotPassword(body.email);
  }

  @Post('reset')
  @ApiOperation({ summary: 'Reset password by using reset hash' })
  async resetPassword(
    @Body() body: PasswordDto,
    @Query() { resetHash }: ResetHashDto
  ) {
    return this.authService.resetPassword(resetHash, body.password);
  }

  @Post('resend')
  @ApiOperation({ summary: 'Resend invitation to new registered user' })
  async resendInvitation(@Body() { email }: EmailDto) {
    return this.authService.resendInvitationRequest(email);
  }

  @Get('/resend-invite/:email')
  @ApiOperation({
    summary: 'Request new invitation token for new invited user',
  })
  async resendInvite(@Param() { email }: EmailDto) {
    return this.authService.requestNewInvitationToken(email);
  }
}
