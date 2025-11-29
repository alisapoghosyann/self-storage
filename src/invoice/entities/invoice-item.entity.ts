import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  Table,
} from 'sequelize-typescript';
import { Invoice } from './invoice.entity';
import { InvoiceTransactions } from './invoice-transactions.entity';

export enum InvoiceItemRelationEnum {
  insurance = 'insurance',
  rental = 'rental',
  fees = 'fees',
  merchandises = 'merchandises',
  taxes = 'taxes',
}

@Table({
  tableName: 'invoice_items',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class InvoiceItem extends Model {
  @Column({ type: DataType.INTEGER, allowNull: false })
  invoiceItemAmount!: number;

  @Column({ type: DataType.INTEGER, allowNull: true })
  invoiceItemPaid!: number;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  description!: string;

  @ForeignKey(() => Invoice)
  @Column({ type: DataType.INTEGER, allowNull: false })
  invoiceId!: number;

  @BelongsTo(() => Invoice)
  invoice!: Invoice;

  @Column({
    type: DataType.ENUM(...Object.values(InvoiceItemRelationEnum)),
    allowNull: true,
  })
  relatedTo?: InvoiceItemRelationEnum;

  @HasMany(() => InvoiceTransactions)
  InvoiceTransactions!: InvoiceTransactions[];
}
