import {
  Controller,
  Post,
  Req,
  Res,
  Headers,
  BadRequestException,
  UnauthorizedException,
  Get,
} from '@nestjs/common';
import { AnvilService } from './anvil.service';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '@/auth/decorators/public.decorator';
import { Request } from 'express';

@ApiTags('Anvil')
@Controller('anvil')
export class AnvilController {
  constructor(private readonly anvilService: AnvilService) {}

  @Post('/webhook')
  @Public()
  async receiveWebhook(@Req() req: Request) {
    try {
      const rawBody = req.body as any;
      let payload: { action: string; token: string; data: any } = JSON.parse(
        rawBody.toString('utf-8')
      );

      if (!this.anvilService.verifyAnvilToken(payload.token)) {
        throw new UnauthorizedException('Invalid webhook token');
      }

      await this.anvilService.handleWebhook(payload as any);
      return 'Webhook received';
    } catch (error) {
      throw new BadRequestException('Invalid JSON payload');
    }
  }
}
