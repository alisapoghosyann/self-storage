import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { FilterOption } from './filter_options.entity';
import { FacilityFilters } from './facility_filters.entity';
import { UnitFilters } from '@/unit/entities/unit_filters.entity';

@Table({
  tableName: 'filter',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Filter extends Model {
  @Column({ type: DataType.STRING(1024), unique: true, allowNull: false })
  name!: string;

  @Column({ type: DataType.BOOLEAN, allowNull: true })
  allowMultipleChoice!: boolean;

  @Column({ type: DataType.BOOLEAN, allowNull: false })
  isRequired!: boolean;

  @HasMany(() => FilterOption)
  filterOptions!: FilterOption[];

  @HasMany(() => FacilityFilters)
  facilityFilters!: FacilityFilters[];

  @HasMany(() => UnitFilters)
  unitFilters!: UnitFilters[];
}
