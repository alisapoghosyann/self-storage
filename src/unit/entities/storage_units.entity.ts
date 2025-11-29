import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
  HasMany,
} from 'sequelize-typescript';
import { PricingGroup } from '@/pricing/entities/pricing_group.entity';
import { UnitPackage } from '@/package/entities/unit_package.entity';
import { UnitDimension } from './unit_dimensions.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { UnitFilters } from './unit_filters.entity';
import { UnitPackageType } from '@/package/entities/package_type.entity';
import { Rental } from '@/rental/entities/rental.entity';

@Table({
  tableName: 'storage_units',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class StorageUnit extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @HasMany(() => Rental)
  rentals!: Rental[];

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => PricingGroup)
  @Column({ type: DataType.INTEGER, allowNull: false })
  pricingGroupId!: number;

  @BelongsTo(() => PricingGroup)
  pricingGroup!: PricingGroup;

  @HasMany(() => UnitFilters)
  filters!: UnitFilters;

  @Column({ type: DataType.BOOLEAN, allowNull: false })
  rentable!: boolean;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  rentableReason?: string;

  @Column({ type: DataType.FLOAT })
  doorWidth?: number;

  @Column({ type: DataType.FLOAT })
  doorHeight?: number;

  @ForeignKey(() => UnitDimension)
  @Column({ type: DataType.INTEGER, allowNull: false })
  unitDimensionsId!: number;

  @BelongsTo(() => UnitDimension)
  unitDimensions!: UnitDimension;

  @HasMany(() => UnitPackage)
  unitPackages!: UnitPackage[];

  @HasMany(() => UnitPackageType)
  unitPackageTypes!: UnitPackageType[];
}
