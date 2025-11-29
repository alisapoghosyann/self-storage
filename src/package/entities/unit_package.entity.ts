import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { UnitPackageType } from './package_type.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';

@Table({
  tableName: 'storage_unit_package_type',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class UnitPackage extends Model {
  @ForeignKey(() => StorageUnit)
  @Column({ type: DataType.INTEGER, allowNull: false })
  unitId!: number;

  @BelongsTo(() => StorageUnit)
  unit!: StorageUnit;

  @ForeignKey(() => UnitPackageType)
  @Column({ type: DataType.INTEGER, allowNull: false })
  packageTypeId!: number;

  @BelongsTo(() => UnitPackageType)
  packageType!: UnitPackageType;
}
