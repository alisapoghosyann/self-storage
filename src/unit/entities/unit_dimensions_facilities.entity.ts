import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { UnitDimension } from './unit_dimensions.entity';

@Table({
  tableName: 'unit_dimensions_facilities',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class UnitDimensionsFacility extends Model {
  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => UnitDimension)
  @Column({ type: DataType.INTEGER, allowNull: false })
  unitDimensionsId!: number;

  @BelongsTo(() => UnitDimension)
  unitDimensions!: UnitDimension;
}
