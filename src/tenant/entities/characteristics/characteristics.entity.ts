import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  HasMany,
  BelongsTo,
} from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { TenantCharacteristic } from './tenant_characteristics.entity';
import { CharacteristicDetails } from './characteristics_details.entity';

@Table({
  tableName: 'characteristics',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Characteristics extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name?: string;

  @Column({ type: DataType.BOOLEAN, allowNull: false })
  isActive?: boolean;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @HasMany(() => TenantCharacteristic)
  characteristic!: TenantCharacteristic[];

  @HasMany(() => CharacteristicDetails)
  characteristicDetails!: CharacteristicDetails[];
}
