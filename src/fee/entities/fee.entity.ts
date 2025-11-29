import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { FeesFacilities } from './fee.facilities.entity';
import { RentalSettingsFees } from './rental_settings_fees.entity';

export enum FeeCategoryEnum {
  reservation = 'reservation',
  monthly = 'monthly',
  delinquency = 'delinquency',
  moveOutFees = 'moveOutFees',
}

@Table({
  tableName: 'fees',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Fee extends Model {
  @Column({ type: DataType.STRING, allowNull: false })
  name!: string;

  @Column({ type: DataType.INTEGER, allowNull: false })
  amount!: number;

  @Column({
    type: DataType.ENUM(...Object.values(FeeCategoryEnum)),
  })
  category!: FeeCategoryEnum;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  description!: string;

  @HasMany(() => FeesFacilities)
  feesFacilities!: FeesFacilities[];

  @HasMany(() => RentalSettingsFees)
  rentalSettingsFees!: RentalSettingsFees[];
}
