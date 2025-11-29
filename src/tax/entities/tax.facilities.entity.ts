import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { Tax } from './tax.entity';

@Table({
  tableName: 'taxes_facilities',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class TaxesFacilities extends Model {
  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => Tax)
  @Column({ type: DataType.INTEGER, allowNull: false })
  taxId!: number;

  @BelongsTo(() => Tax)
  taxes!: Tax[];
}
