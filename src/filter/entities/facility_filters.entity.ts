import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Filter } from './filter.entity';
import { Facility } from '@/facility/entities/facilities.entity';

@Table({
  tableName: 'facility_filters',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class FacilityFilters extends Model {
  @ForeignKey(() => Filter)
  @Column({ type: DataType.INTEGER, allowNull: false })
  filterId!: number;

  @BelongsTo(() => Filter)
  filter!: Filter;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;
}
