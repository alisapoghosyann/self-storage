import {
  Table,
  Column,
  Model,
  DataType,
  HasMany,
  ForeignKey,
  BelongsTo,
  AllowNull,
} from 'sequelize-typescript';
import { TenantCharacteristic } from './characteristics/tenant_characteristics.entity';
import { TenantBusinessNames } from './tenant-business-names.entity';
import { Rental } from '@/rental/entities/rental.entity';
import { PaymentMethods } from '@/stripe/entities/payment-methods.entity';
import { TenantFacilities } from './tenant_facilities.entity';
import { Website } from '@/website/entities/website.entity';
import { Invoice } from '@/invoice/entities/invoice.entity';
import { PaymentTransaction } from '@/stripe/entities/transactions.entity';

export enum TenantTypeEnum {
  tenant = 'tenant',
  lead = 'lead',
  new_lead = 'new_lead',
}

@Table({
  tableName: 'tenants',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Tenant extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  firstName!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  lastName!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  email!: string;

  @Column({ type: DataType.DATE, allowNull: true })
  dateOfBirth!: Date;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  automatedVerificationId?: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  verificationType?: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  password!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  refreshToken?: string;

  @Column({ type: DataType.INTEGER, allowNull: true })
  otp?: number;

  @Column({ type: DataType.STRING, allowNull: true })
  stripeCustomerId?: string;

  @HasMany(() => TenantBusinessNames)
  businessNames!: TenantBusinessNames[];

  @HasMany(() => PaymentMethods)
  paymentMethods!: PaymentMethods[];

  @HasMany(() => PaymentTransaction)
  transactions!: PaymentTransaction[];

  @HasMany(() => TenantCharacteristic)
  tenantCharacteristics!: TenantCharacteristic[];

  @HasMany(() => TenantFacilities)
  tenantFacilities!: TenantFacilities[];

  @HasMany(() => Invoice)
  invoices!: Invoice[];

  @HasMany(() => Rental)
  rental!: Rental[];

  @ForeignKey(() => Website)
  companyWebsiteId!: number;

  @BelongsTo(() => Website)
  companyWebsite!: Website;
}
