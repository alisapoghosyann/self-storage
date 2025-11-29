import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  Table,
} from 'sequelize-typescript';
import { Tenant } from '@/tenant/entities/tenant.entity';
import { InvoiceItem } from './invoice-item.entity';
import { Rental } from '@/rental/entities/rental.entity';
import { InvoiceTransactions } from './invoice-transactions.entity';

export enum InvoiceStatusEnum {
  overdue = 'overdue',
  paid = 'paid',
  upcoming = 'upcoming',
}

export enum InvoiceTypeEnum {
  initial = 'initial',
  import = 'import',
  monthly = 'monthly',
}

@Table({
  tableName: 'invoices',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Invoice extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false, unique: true })
  referenceNumber!: string;

  @Column({
    type: DataType.DATE,
    allowNull: false,
    defaultValue: () => {
      const now = new Date();
      const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return lastDayOfMonth;
    },
  })
  dueDate!: Date;

  @Column({
    type: DataType.ENUM(...Object.values(InvoiceTypeEnum)),
    allowNull: false,
    defaultValue: InvoiceTypeEnum.initial,
  })
  type!: InvoiceTypeEnum;

  @Column({
    type: DataType.ENUM(...Object.values(InvoiceStatusEnum)),
    allowNull: false,
    defaultValue: InvoiceStatusEnum.upcoming,
  })
  status!: InvoiceStatusEnum;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  currency!: string;

  @Column({ type: DataType.INTEGER, allowNull: true })
  totalAmount!: number;

  @Column({ type: DataType.INTEGER, allowNull: true, defaultValue: 0 })
  totalPaid!: number;

  @Column({ type: DataType.STRING(1024), allowNull: true, defaultValue: null })
  pdfUrl!: string | null;

  @HasMany(() => InvoiceItem)
  invoiceItems!: InvoiceItem[];

  @HasMany(() => InvoiceTransactions)
  transactions!: InvoiceTransactions[];

  @ForeignKey(() => Tenant)
  @Column({ type: DataType.INTEGER, allowNull: true })
  tenantId?: number;

  @BelongsTo(() => Tenant)
  tenant?: Tenant;

  @ForeignKey(() => Rental)
  @Column({ type: DataType.INTEGER, allowNull: true })
  rentalId?: number;

  @BelongsTo(() => Rental)
  rental?: Rental;
}
