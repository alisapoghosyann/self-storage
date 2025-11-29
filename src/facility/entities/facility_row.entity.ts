import {
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Facility } from './facilities.entity';

@Table({
  tableName: 'facility_rows',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class FacilityRow extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  rowId!: string;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  order!: number;
}
