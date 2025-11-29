import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Tenant } from './tenant.entity';
import { Rental } from '@/rental/entities/rental.entity';

@Table({
  tableName: 'tenant_business_names',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class TenantBusinessNames extends Model {
  @ForeignKey(() => Rental)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    onDelete: 'SET NULL',
  })
  rentalId?: number;

  @BelongsTo(() => Rental)
  rental?: Rental;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  businessName!: string;

  @ForeignKey(() => Tenant)
  @Column({ type: DataType.INTEGER, allowNull: false })
  tenantId!: number;

  @BelongsTo(() => Tenant)
  tenant!: Tenant;
}
