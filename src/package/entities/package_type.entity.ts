import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  Table,
} from 'sequelize-typescript';
import { StorageUnitPackage } from './package.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { UnitPackage } from './unit_package.entity';
import { PackageTypeFeatures } from './package_type_features.entity';
import { Rental } from '@/rental/entities/rental.entity';

@Table({
  tableName: 'unit_package_types',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class UnitPackageType extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @ForeignKey(() => StorageUnit)
  @Column({ type: DataType.INTEGER, allowNull: false })
  exampleUnitId!: number;

  @BelongsTo(() => StorageUnit)
  exampleUnit!: StorageUnit;

  @ForeignKey(() => StorageUnitPackage)
  @Column({ type: DataType.INTEGER, allowNull: false })
  unitPackageId!: number;

  @BelongsTo(() => StorageUnitPackage)
  unitPackage!: StorageUnitPackage;

  @HasMany(() => UnitPackage)
  units!: UnitPackage[];

  @HasMany(() => Rental)
  rentals!: Rental[];

  @HasMany(() => PackageTypeFeatures)
  packageTypeFeatures!: PackageTypeFeatures;
}
