import {
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
  BelongsTo,
} from 'sequelize-typescript';
import { Facility } from './facilities.entity';

export enum WeekdaysEnum {
  MON = 'MON',
  TUE = 'TUE',
  WED = 'WED',
  THU = 'THU',
  FRI = 'FRI',
  SAT = 'SAT',
  SUN = 'SUN',
}

@Table({
  tableName: 'working_hours',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class WorkingHours extends Model {
  @Column({
    type: DataType.ENUM(...Object.values(WeekdaysEnum)),
    allowNull: false,
  })
  weekday!: WeekdaysEnum;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  from!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  to!: string;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;
}
