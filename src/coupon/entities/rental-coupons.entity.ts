import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Coupon } from './coupon.entity';
import { Rental } from '@/rental/entities/rental.entity';

@Table({
  tableName: 'rentals_coupons',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class RentalCoupons extends Model {
  @ForeignKey(() => Rental)
  @Column({ type: DataType.INTEGER })
  rentalId!: number;

  @BelongsTo(() => Rental)
  rental!: Rental;

  @ForeignKey(() => Coupon)
  @Column({ type: DataType.INTEGER, allowNull: false })
  couponId!: number;

  @BelongsTo(() => Coupon)
  coupon!: Coupon;
}
