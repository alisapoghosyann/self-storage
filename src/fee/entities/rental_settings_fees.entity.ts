import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { Fee } from './fee.entity';
import { RentalSettings } from '@/rental/entities/rental_settings.entity';

@Table({
  tableName: 'rental_settings_fees',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class RentalSettingsFees extends Model {
  @ForeignKey(() => RentalSettings)
  @Column({ type: DataType.INTEGER })
  rentalSettingsId!: number;

  @BelongsTo(() => RentalSettings)
  rentalSettings!: RentalSettings;

  @ForeignKey(() => Fee)
  @Column({ type: DataType.INTEGER, allowNull: false })
  feeId!: number;

  @BelongsTo(() => Fee)
  fees!: Fee[];
}
