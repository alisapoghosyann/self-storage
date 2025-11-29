import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Website } from './website.entity';
import { Facility } from '@/facility/entities/facilities.entity';

@Table({
  tableName: 'facility_websites',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class FacilityWebsite extends Model {
  @ForeignKey(() => Website)
  @Column({ type: DataType.INTEGER, allowNull: false })
  websiteId!: number;

  @BelongsTo(() => Website)
  website!: Website;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @Column({ type: DataType.BOOLEAN, allowNull: false })
  defaultFacility!: boolean;
}
