import { UnitDimension } from './../../unit/entities/unit_dimensions.entity';
import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  Table,
} from 'sequelize-typescript';
import { UnitPackageType } from './package_type.entity';
import { Facility } from '@/facility/entities/facilities.entity';

@Table({
  tableName: 'storage_unit_packages',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class StorageUnitPackage extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  packageImage!: string;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => UnitDimension)
  @Column({ type: DataType.INTEGER, allowNull: false })
  unitDimensionId!: number;

  @BelongsTo(() => UnitDimension)
  unitDimension!: UnitDimension;

  @HasMany(() => UnitPackageType)
  packageTypes!: UnitPackageType[];
}
