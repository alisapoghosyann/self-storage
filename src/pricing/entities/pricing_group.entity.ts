import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { Pricing } from './pricing.entity';
import { FacilityPricing } from './facility_pricing.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';

@Table({
  tableName: 'pricing_groups',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class PricingGroup extends Model {
  @HasMany(() => FacilityPricing)
  facilityPricing!: FacilityPricing[];

  @Column({ type: DataType.STRING(1024) })
  name?: string;

  @Column({ type: DataType.INTEGER })
  basePrice?: number;

  @HasMany(() => Pricing, {
    onDelete: 'CASCADE',
  })
  pricing!: Pricing[];

  @HasMany(() => StorageUnit)
  storageUnits!: StorageUnit[];
}
