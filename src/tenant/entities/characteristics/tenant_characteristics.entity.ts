import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  HasMany,
  BelongsTo,
} from 'sequelize-typescript';
import { Tenant } from '../tenant.entity';
import { TenantCharacteristicDetails } from './tenant_characteristics_details.entity';
import { Characteristics } from './characteristics.entity';

@Table({
  tableName: 'tenant_characteristics',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class TenantCharacteristic extends Model {
  @Column({ type: DataType.DATE })
  startDate?: Date;

  @Column({ type: DataType.DATE })
  endDate?: Date;

  @ForeignKey(() => Tenant)
  @Column({ type: DataType.INTEGER, allowNull: false })
  tenantId!: number;

  @BelongsTo(() => Tenant)
  tenant!: Tenant;

  @ForeignKey(() => Characteristics)
  @Column({ type: DataType.INTEGER, allowNull: false })
  characteristicId!: number;

  @BelongsTo(() => Characteristics)
  characteristic!: Characteristics;

  @HasMany(() => TenantCharacteristicDetails)
  details!: TenantCharacteristicDetails[];
}
