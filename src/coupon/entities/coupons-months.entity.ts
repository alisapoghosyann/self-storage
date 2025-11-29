import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Coupon } from './coupon.entity';

export enum DiscountTypeEnum {
  percentage_discount = 'percentage_discount',
  amount_discount = 'amount_discount',
  fixed_price = 'fixed_price',
}

@Table({
  tableName: 'coupons_months',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class CouponsMonths extends Model {
  @ForeignKey(() => Coupon)
  @Column({ type: DataType.INTEGER, allowNull: false })
  couponId!: number;

  @BelongsTo(() => Coupon)
  coupon!: Coupon;

  @Column({ type: DataType.INTEGER, allowNull: false })
  fromMonth!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  toMonth!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  discountAmount!: number;

  @Column({
    type: DataType.ENUM(...Object.values(DiscountTypeEnum)),
    allowNull: false,
  })
  discountType!: DiscountTypeEnum;
}
