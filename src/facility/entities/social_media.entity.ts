import {
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
  BelongsTo,
} from 'sequelize-typescript';
import { Facility } from './facilities.entity';

@Table({
  tableName: 'social_media',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class SocialMedia extends Model {
  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  url!: string;
}
