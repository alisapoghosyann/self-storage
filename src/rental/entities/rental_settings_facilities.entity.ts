import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { RentalSettings } from './rental_settings.entity';

@Table({
  tableName: 'rental_settings_facilities',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class RentalSettingsFacilities extends Model {
  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => RentalSettings)
  @Column({ type: DataType.INTEGER, allowNull: false })
  rentalSettingsId!: number;

  @BelongsTo(() => RentalSettings)
  rentalSettings!: RentalSettings;
}
