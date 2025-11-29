import { Body, Controller, Post } from '@nestjs/common';
import { TwilioService } from './twilio.service';
import { ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';

@Controller('twilio')
export class TwilioController {
  constructor(private readonly twilioService: TwilioService) {}

  @Post('send')
  @ApiOperation({
    summary: 'Send an SMS',
    description: 'Sends an SMS to a specified phone number with a message',
  })
  @ApiBody({
    description: 'Phone number and message content',
    type: Object,
    schema: {
      type: 'object',
      properties: {
        to: {
          type: 'string',
          example: '+1234567890',
          description: 'Recipient phone number in E.164 format',
        },
        message: {
          type: 'string',
          example: 'Your verification code is 123456',
          description: 'Message content to be sent via SMS',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'SMS sent successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'SMS sent successfully' },
        response: { type: 'object' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Failed to send SMS',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: 'Failed to send SMS' },
      },
    },
  })
  async sendSms(@Body() body: { to: string; message: string }) {
    const { to, message } = body;
    try {
      const response = await this.twilioService.sendSms(to, message);
      return { success: true, message: 'SMS sent successfully', response };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}
