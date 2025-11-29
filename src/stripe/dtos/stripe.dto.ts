import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  ValidateIf,
  IsEmail,
  IsNumber,
  IsEnum,
  IsOptional,
  IsObject,
  Min,
} from 'class-validator';
import { TransactionTypeEnum } from '../entities/transactions.entity';
import { CurrencyEnum } from '@/company/entities/global_companies.entity';
import Stripe from 'stripe';
import { TenantIdDto } from '@/tenant/dtos/index.dto';

enum SendTypeEnum {
  phone = 'phoneNumber',
  email = 'email',
}

export class SendUrlDto {
  @ApiProperty({ type: String })
  @ValidateIf((o) => o.sendingType === SendTypeEnum.email)
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ type: String })
  @ValidateIf((o) => o.sendingType === SendTypeEnum.phone)
  @IsNotEmpty()
  phoneNumber!: string;

  @ApiProperty({ type: String, enum: SendTypeEnum })
  @IsNotEmpty()
  sendingType!: SendTypeEnum;

  @ApiProperty({ type: String })
  @IsNotEmpty()
  verificationUrl!: string;

  @ApiProperty({ type: String })
  @IsNotEmpty()
  fullName!: string;
}

export class CreateCardSetupDto extends TenantIdDto {
  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  facilityId!: number;
}

export class ConfirmCardPaymentMethodDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  tenantId!: number;

  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  stripePaymentMethodId!: string;
}

export class PayWithCardDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  rentalId!: number;

  @ApiProperty({ type: Number })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  facilityId!: number;

  @ApiProperty({ type: Number })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  paymentMethodId!: number;

  @ApiProperty({ type: String, enum: CurrencyEnum })
  @IsEnum(CurrencyEnum)
  currency!: keyof typeof CurrencyEnum;

  @ApiPropertyOptional({ type: Number })
  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount!: number;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, string>;

  @ApiProperty({ type: String, enum: TransactionTypeEnum })
  @IsEnum(TransactionTypeEnum)
  @IsNotEmpty()
  transactionType!: TransactionTypeEnum;
}

export class RefundPaymentDto {
  paymentIntentId!: string;
  tenantId!: number;
  amount?: number;
  reason?: Stripe.RefundCreateParams.Reason;
}
