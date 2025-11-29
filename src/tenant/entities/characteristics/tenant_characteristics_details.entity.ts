import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { TenantCharacteristic } from './tenant_characteristics.entity';
import { CharacteristicDetails } from './characteristics_details.entity';

@Table({
  tableName: 'tenant_characteristics_details',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class TenantCharacteristicDetails extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  value!: string;

  @ForeignKey(() => TenantCharacteristic)
  @Column({ type: DataType.INTEGER, allowNull: false })
  tenantCharacteristicId!: number;

  @BelongsTo(() => TenantCharacteristic)
  tenantCharacteristic!: TenantCharacteristic;

  @ForeignKey(() => CharacteristicDetails)
  @Column({ type: DataType.INTEGER, allowNull: false })
  characteristicDetailId!: number;

  @BelongsTo(() => CharacteristicDetails)
  characteristicDetail!: CharacteristicDetails;
}
