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
import { PaymentTransaction } from './transactions.entity';

export enum PaymentMethodTypesEnum {
  card = 'card',
  ach = 'us_bank_account',
  cash = 'cash',
  check = 'check',
}

@Table({
  tableName: 'payment_methods',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class PaymentMethods extends Model {
  @Column({ type: DataType.STRING })
  stripePaymentMethodId!: string;

  @Column({ type: DataType.STRING, allowNull: true })
  last4?: string;

  @Column({ type: DataType.STRING, allowNull: true })
  brand!: string;

  @Column({
    type: DataType.ENUM(...Object.values(PaymentMethodTypesEnum)),
    allowNull: true,
  })
  type!: PaymentMethodTypesEnum;

  @Column({ type: DataType.BOOLEAN, allowNull: true })
  isPrimary!: boolean;

  @HasMany(() => PaymentTransaction)
  transactions!: PaymentTransaction[];

  @ForeignKey(() => Tenant)
  @Column({ type: DataType.INTEGER, allowNull: false })
  tenantId!: number;

  @BelongsTo(() => Tenant)
  tenant!: Tenant;
}
