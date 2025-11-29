import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Twilio from 'twilio';

@Injectable()
export class TwilioService {
  private client: Twilio.Twilio;
  private phoneNumber: string;

  constructor(private readonly configService: ConfigService) {
    this.phoneNumber = this.configService.get<string>(
      'TWILIO.phoneNumber'
    ) as string;

    this.client = Twilio(
      this.configService.get<string>('TWILIO.accountSId'),
      this.configService.get<string>('TWILIO.authToken')
    );
  }

  async sendSms(to: string, body: string) {
    try {
      const message = await this.client.messages.create({
        body: body,
        from: this.phoneNumber,
        to: to,
      });
      return message;
    } catch (error: any) {
      throw new Error('Failed to send SMS: ' + error.message);
    }
  }
}
