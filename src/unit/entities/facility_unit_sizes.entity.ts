import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { UnitSize } from './unit_size.entity';

@Table({
  tableName: 'facility_unit_size',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class FacilityUnitSize extends Model {
  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => UnitSize)
  @Column({ type: DataType.INTEGER, allowNull: false })
  unitSizeId!: number;

  @BelongsTo(() => UnitSize)
  unitSize!: UnitSize;
}
