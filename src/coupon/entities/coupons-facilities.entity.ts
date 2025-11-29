import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { Coupon } from './coupon.entity';

@Table({
  tableName: 'coupons_facilities',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class CouponsFacilities extends Model {
  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => Coupon)
  @Column({ type: DataType.INTEGER, allowNull: false })
  couponId!: number;

  @BelongsTo(() => Coupon)
  coupon!: Coupon;
}
