import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Merchandises } from './merchandises.entity';
import { Facility } from '@/facility/entities/facilities.entity';

@Table({
  tableName: 'facility_merchandises',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class FacilityMerchandise extends Model {
  @ForeignKey(() => Merchandises)
  @Column({ type: DataType.INTEGER, allowNull: false })
  merchandiseId!: number;

  @BelongsTo(() => Merchandises)
  merchandise!: Merchandises;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @Column({ type: DataType.INTEGER, allowNull: false })
  price!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  inventory!: number;
}
