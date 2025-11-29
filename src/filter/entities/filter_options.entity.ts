import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  Table,
} from 'sequelize-typescript';
import { Filter } from './filter.entity';
import { PackageTypeFeatures } from '@/package/entities/package_type_features.entity';

@Table({
  tableName: 'filter_options',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class FilterOption extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @ForeignKey(() => Filter)
  @Column({ type: DataType.INTEGER, allowNull: false })
  filterId!: number;

  @BelongsTo(() => Filter)
  filter!: Filter;

  @HasMany(() => PackageTypeFeatures)
  packageTypeFeatures!: PackageTypeFeatures[];
}
