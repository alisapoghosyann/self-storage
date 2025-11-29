import { Rental } from '@/rental/entities/rental.entity';
import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';

@Table({
  tableName: 'stored_vehicles',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class StoredVehicles extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  make!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  model!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  vin!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  licensePlateNumber!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  licenseState!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  description!: string;

  @ForeignKey(() => Rental)
  @Column({ type: DataType.INTEGER, allowNull: false })
  rentalId!: number;

  @BelongsTo(() => Rental)
  rental!: Rental;
}
