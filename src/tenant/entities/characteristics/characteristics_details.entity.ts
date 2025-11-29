import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  HasMany,
  BelongsTo,
} from 'sequelize-typescript';
import { TenantCharacteristicDetails } from './tenant_characteristics_details.entity';
import { Characteristics } from './characteristics.entity';

@Table({
  tableName: 'characteristic_details',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class CharacteristicDetails extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name?: string;

  @ForeignKey(() => Characteristics)
  @Column({ type: DataType.INTEGER, allowNull: false })
  characteristicId!: number;

  @BelongsTo(() => Characteristics)
  characteristic!: Characteristics;

  @HasMany(() => TenantCharacteristicDetails)
  characteristicDetails!: TenantCharacteristicDetails[];
}
