import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { StorageUnit } from './storage_units.entity';
import { UnitDimensionsFacility } from './unit_dimensions_facilities.entity';
import { StorageUnitPackage } from '@/package/entities/package.entity';

@Table({
  tableName: 'unit_dimensions',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class UnitDimension extends Model {
  @Column({ type: DataType.FLOAT, allowNull: false })
  x!: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  y!: number;

  @Column({ type: DataType.FLOAT })
  z?: number;

  @HasMany(() => UnitDimensionsFacility)
  unitDimensionsFacility!: UnitDimensionsFacility[];

  @HasMany(() => StorageUnit)
  storageUnit!: StorageUnit[];

  @HasMany(() => StorageUnitPackage)
  unitPackage!: StorageUnitPackage[];
}
