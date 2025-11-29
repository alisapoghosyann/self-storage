import {
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
  BelongsTo,
} from 'sequelize-typescript';
import { FilterOption } from '@/filter/entities/filter_options.entity';
import { UnitPackageType } from './package_type.entity';

@Table({
  tableName: 'unit_package_features',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class PackageTypeFeatures extends Model {
  @ForeignKey(() => FilterOption)
  @Column({ type: DataType.INTEGER, allowNull: false })
  optionId!: number;

  @BelongsTo(() => FilterOption)
  option!: FilterOption;

  @ForeignKey(() => UnitPackageType)
  @Column({ type: DataType.INTEGER, allowNull: false })
  packageTypeId!: number;

  @BelongsTo(() => UnitPackageType)
  packageType!: UnitPackageType;
}
