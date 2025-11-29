import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { CouponsFacilities } from './coupons-facilities.entity';
import { CouponsUnitPackages } from './coupons-unit-packages.entity';
import { RentalSettings } from '@/rental/entities/rental_settings.entity';
import { RentalCoupons } from './rental-coupons.entity';
import { CouponsMonths } from './coupons-months.entity';

@Table({
  tableName: 'coupons',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Coupon extends Model {
  @Column({ type: DataType.STRING, allowNull: false })
  name!: string;

  @Column({ type: DataType.INTEGER, allowNull: false })
  prepayAmount!: number;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  autopay!: boolean;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  description!: string;

  @Column({ type: DataType.DATE, allowNull: false })
  effectiveDateFrom!: Date;

  @Column({ type: DataType.DATE, allowNull: false })
  effectiveDateTo!: Date;

  @HasMany(() => CouponsFacilities)
  couponsFacilities!: CouponsFacilities[];

  @HasMany(() => CouponsUnitPackages)
  couponsUnitPackages!: CouponsUnitPackages[];

  @HasMany(() => CouponsMonths)
  couponsMonths!: CouponsMonths[];

  @HasMany(() => RentalCoupons)
  rentalCoupons!: RentalCoupons[];
}
