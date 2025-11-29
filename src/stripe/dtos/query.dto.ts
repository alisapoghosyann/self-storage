import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { IsArray, IsOptional, IsEnum, IsBoolean } from 'class-validator';
import {
  TransactionStatusEnum,
  TransactionTypeEnum,
} from '../entities/transactions.entity';
import { Transform } from 'class-transformer';
import { PaymentMethodTypesEnum } from '../entities/payment-methods.entity';
import {
  FacilityFilterQueryDto,
  PageQueryDto,
  PeriodQueryDto,
  SearchQueryDto,
} from '@/common/dtos';
import { CsvQueryDto } from '@/common/dtos/query.dto';

export class GetAllTransactionsQueryDto extends IntersectionType(
  PeriodQueryDto,
  PageQueryDto,
  FacilityFilterQueryDto,
  CsvQueryDto,
  SearchQueryDto
) {
  @ApiPropertyOptional({
    type: String,
    enum: TransactionStatusEnum,
    isArray: true,
  })
  @Transform(({ value }) => {
    if (typeof value === 'string') return [value];
    return value;
  })
  @IsOptional()
  @IsArray()
  @IsEnum(TransactionStatusEnum, { each: true })
  transactionStatuses?: TransactionStatusEnum[];

  @ApiPropertyOptional({
    type: String,
    enum: TransactionTypeEnum,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(TransactionTypeEnum, { each: true })
  transactionTypes?: TransactionTypeEnum[];

  @ApiPropertyOptional({
    type: String,
    enum: PaymentMethodTypesEnum,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(PaymentMethodTypesEnum, { each: true })
  paymentMethods?: PaymentMethodTypesEnum[];
}
