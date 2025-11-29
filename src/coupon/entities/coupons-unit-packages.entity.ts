import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Coupon } from './coupon.entity';
import { RentalSettings } from '@/rental/entities/rental_settings.entity';
import { UnitPackage } from '@/package/entities/unit_package.entity';

@Table({
  tableName: 'coupons_unit_packages',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class CouponsUnitPackages extends Model {
  @ForeignKey(() => RentalSettings)
  @Column({ type: DataType.INTEGER })
  couponId!: number;

  @BelongsTo(() => Coupon)
  coupon!: Coupon;

  @ForeignKey(() => UnitPackage)
  @Column({ type: DataType.INTEGER, allowNull: false })
  unitPackageId!: number;

  @BelongsTo(() => UnitPackage)
  unitPackage!: UnitPackage[];
}
