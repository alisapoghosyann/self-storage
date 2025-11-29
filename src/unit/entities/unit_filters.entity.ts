import {
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
  BelongsTo,
} from 'sequelize-typescript';
import { StorageUnit } from './storage_units.entity';
import { Filter } from '@/filter/entities/filter.entity';
import { FilterOption } from '@/filter/entities/filter_options.entity';

@Table({
  tableName: 'storage_unit_filters',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class UnitFilters extends Model {
  @ForeignKey(() => Filter)
  @Column({ type: DataType.INTEGER, allowNull: false })
  filterId!: number;

  @BelongsTo(() => Filter)
  filter!: Filter;

  @ForeignKey(() => FilterOption)
  @Column({ type: DataType.INTEGER, allowNull: false })
  optionId!: number;

  @BelongsTo(() => FilterOption)
  option!: FilterOption;

  @ForeignKey(() => StorageUnit)
  @Column({ type: DataType.INTEGER, allowNull: false })
  unitId!: number;

  @BelongsTo(() => StorageUnit)
  unit!: StorageUnit;
}
