import {
  Controller,
  Post,
  Req,
  Headers,
  Param,
  Res,
  UseGuards,
  Body,
  Get,
} from '@nestjs/common';
import { StripeService } from './stripe.service';
import * as StripeLib from 'stripe';
import { Request, Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DatabaseService } from '@/database/database.service';
import { TenantService } from '@/tenant/tenant.service';
import { Public } from '@/auth/decorators/public.decorator';
import { AccessTokenGuard } from '@/auth/guards/access-token.guard';
import {
  ConfirmCardPaymentMethodDto,
  CreateCardSetupDto,
  PayWithCardDto,
  SendUrlDto,
} from './dtos/stripe.dto';
import { CompanyIdDto } from '@/common';
import { envVar } from '@/config';
import { IncomingHttpHeaders } from 'http';
import { IsAuth } from '@/auth/decorators/auth.decorator';
import { TenantCompIdDto } from '@/tenant/dtos/index.dto';

@ApiTags('Stripe')
@Controller('stripe')
export class StripeController {
  private readonly stripe = new StripeLib.Stripe(envVar.STRIPE.secretKey);

  constructor(
    private readonly stripeService: StripeService,
    private readonly databaseService: DatabaseService,
    private readonly tenantService: TenantService
  ) {}

  @Get('/cards/:companyId/:tenantId')
  @IsAuth()
  async getAll(@Param() param: TenantCompIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.stripeService.getTenantCards.bind(this.stripeService),
      param.companyId
    );

    return wrapper(param.tenantId);
  }

  @Get('/transactions/:companyId/:tenantId')
  @IsAuth()
  async getAllTransactions(@Param() param: TenantCompIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.stripeService.getTenantTransactions.bind(this.stripeService),
      param.companyId
    );

    return wrapper(param.tenantId);
  }

  @Post('pay-by-card/:companyId')
  @IsAuth()
  async payByCard(
    @Param() params: CompanyIdDto,
    @Body() payload: PayWithCardDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.stripeService.payWithSavedCard.bind(this.stripeService),
      params.companyId
    );

    return wrapper(payload);
  }

  @Post('create-card-setup')
  @IsAuth()
  async createCardSetup(@Body() payload: CreateCardSetupDto) {
    return this.stripeService.createCardSetupIntent(payload);
  }

  @Post('confirm-card-method/:companyId')
  @IsAuth()
  async confirmCardMethod(
    @Body() payload: ConfirmCardPaymentMethodDto,
    @Param() params: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.stripeService.savePaymentMethod.bind(this.stripeService),
      params.companyId
    );
    return wrapper(payload);
  }

  @Post('create-verification/:tenantId/:companyId')
  @IsAuth()
  async createVerification(@Param() params: TenantCompIdDto) {
    const verificationUrl = await this.stripeService.createVerificationSession(
      params.tenantId,
      params.companyId
    );
    return { verificationUrl };
  }

  @Post('webhook')
  @Public()
  async handleWebhook(
    @Req() req: Request,
    @Res() res: Response,
    @Headers() headers: IncomingHttpHeaders
  ) {
    let event: StripeLib.Stripe.Event | undefined;

    const stripe_signature = headers['stripe-signature'];

    try {
      if (typeof stripe_signature === 'string')
        event = this.stripe.webhooks.constructEvent(
          req.body,
          stripe_signature,
          envVar.STRIPE.webhookSecret
        );
    } catch (err: unknown) {
      if (err) {
        return res.status(400).send(`Webhook error`);
      }
    }

    if (event && event.type === 'identity.verification_session.verified') {
      const session = event.data.object;
      const wrapper = await this.databaseService.wrapSwitch(
        this.tenantService.changeAutomatedVerificationStatus.bind(
          this.tenantService
        ),
        Number(session.metadata.companyId)
      );
      return res.json(wrapper(Number(session.metadata.tenantId), session.id));
    } else {
    }

    return res.status(200);
  }

  @Post('/sendUrl')
  @IsAuth()
  @ApiOperation({ summary: 'send to entered tenant upload url' })
  async sendUploadUrlToTenant(@Body() payload: SendUrlDto) {
    return this.stripeService.sendVerificationUrl(payload);
  }
}
