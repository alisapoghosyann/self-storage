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

@Table({
  tableName: 'fees_facilities',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class FeesFacilities extends Model {
  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => Fee)
  @Column({ type: DataType.INTEGER, allowNull: false })
  feeId!: number;

  @BelongsTo(() => Fee)
  fees!: Fee[];
}
