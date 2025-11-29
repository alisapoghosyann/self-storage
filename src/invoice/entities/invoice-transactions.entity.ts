import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { InvoiceItem } from './invoice-item.entity';
import { PaymentTransaction } from '@/stripe/entities/transactions.entity';
import { Invoice } from './invoice.entity';

@Table({
  tableName: 'invoice_transactions',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class InvoiceTransactions extends Model {
  @ForeignKey(() => InvoiceItem)
  @Column({ type: DataType.INTEGER, allowNull: true })
  invoiceItemId?: number;

  @BelongsTo(() => InvoiceItem)
  invoiceItem!: InvoiceItem;

  @ForeignKey(() => Invoice)
  @Column({ type: DataType.INTEGER, allowNull: false })
  invoiceId!: number;

  @BelongsTo(() => Invoice)
  invoice!: Invoice;

  @ForeignKey(() => PaymentTransaction)
  @Column({ type: DataType.INTEGER, allowNull: false })
  transactionId!: number;

  @BelongsTo(() => PaymentTransaction, { as: 'transaction' })
  transaction!: PaymentTransaction;
}
