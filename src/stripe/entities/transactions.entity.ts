import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  Table,
} from 'sequelize-typescript';
import { Tenant } from '../../tenant/entities/tenant.entity';
import { PaymentMethods } from './payment-methods.entity';
import { InvoiceTransactions } from '@/invoice/entities/invoice-transactions.entity';
import { Facility } from '@/facility/entities/facilities.entity';

export enum TransactionStatusEnum {
  succeeded = 'succeeded',
  failed = 'failed',
}

export enum TransactionTypeEnum {
  RENT_PAYMENT = 'Rent Payment',
  FEES_CHARGE = "Fee's Charge",
  TAXES_CHARGE = "Taxe's Charge",
  REFUND_ISSUED = 'Refund Issued',
  MANUAL_ADJUSTMENT = 'Manual Adjustment',
}

@Table({
  tableName: 'transactions',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class PaymentTransaction extends Model {
  @Column({
    type: DataType.ENUM(...Object.values(TransactionTypeEnum)),
    allowNull: false,
  })
  type!: TransactionTypeEnum;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  currency!: string;

  @Column({
    type: DataType.ENUM(...Object.values(TransactionStatusEnum)),
    allowNull: false,
  })
  status!: TransactionStatusEnum;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  referenceNumber!: string;

  @Column({ type: DataType.INTEGER, allowNull: false })
  amount!: number;

  @ForeignKey(() => PaymentTransaction)
  @Column({ type: DataType.INTEGER, allowNull: true })
  parentTransactionId!: number;

  @BelongsTo(() => PaymentTransaction)
  parentTransaction!: PaymentTransaction;

  @ForeignKey(() => Tenant)
  @Column({ type: DataType.INTEGER, allowNull: false })
  tenantId!: number;

  @BelongsTo(() => Tenant)
  tenant!: Tenant;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => PaymentMethods)
  @Column({ type: DataType.INTEGER, allowNull: false })
  paymentMethodId!: number;

  @BelongsTo(() => PaymentMethods)
  paymentMethod!: PaymentMethods;

  @HasMany(() => InvoiceTransactions)
  invoiceTransactions!: InvoiceTransactions;
}
