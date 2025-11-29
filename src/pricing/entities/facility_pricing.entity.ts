import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { PricingGroup } from './pricing_group.entity';

@Table({ tableName: 'facility_pricing', timestamps: true, paranoid: true })
export class FacilityPricing extends Model {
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
}
