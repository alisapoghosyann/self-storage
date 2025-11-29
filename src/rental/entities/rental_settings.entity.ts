import {
  Table,
  Column,
  DataType,
  ForeignKey,
  Model,
  HasMany,
  HasOne,
  BelongsTo,
} from 'sequelize-typescript';
import { RentalSettingsFacilities } from './rental_settings_facilities.entity';
import { Fee } from '@/fee/entities/fee.entity';
import { RentalSettingsFees } from '@/fee/entities/rental_settings_fees.entity';

export enum BillingCycleEnum {
  firstOfMonth = 'firstOfMonth',
  anniversary = 'anniversary',
}

@Table({
  tableName: 'rental_settings',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class RentalSettings extends Model {
  @ForeignKey(() => Fee)
  @Column({ type: DataType.INTEGER, allowNull: false })
  lastFeeId!: number;

  @BelongsTo(() => Fee)
  lastFee!: Fee;

  @Column({
    type: DataType.INTEGER,
  })
  invoiceTiming!: number;

  @Column({
    type: DataType.INTEGER,
  })
  lateFeeTiming!: number;

  @Column({
    type: DataType.ENUM(...Object.values(BillingCycleEnum)),
  })
  billing_cycle!: BillingCycleEnum;

  @HasMany(() => RentalSettingsFacilities)
  rentalSettingsFacilities!: RentalSettingsFacilities[];

  @HasMany(() => RentalSettingsFees)
  rentalSettingsFees!: RentalSettingsFees[];
}
