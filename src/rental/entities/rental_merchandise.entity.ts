import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Merchandises } from '@/merchandise/entities/merchandises.entity';
import { Rental } from './rental.entity';

@Table({
  tableName: 'rental_merchandises',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class RentalMerchandise extends Model {
  @ForeignKey(() => Merchandises)
  @Column({ type: DataType.INTEGER, allowNull: false })
  merchandiseId!: number;

  @BelongsTo(() => Merchandises)
  merchandise!: Merchandises;

  @ForeignKey(() => Rental)
  @Column({ type: DataType.INTEGER, allowNull: false })
  rentalId!: number;

  @BelongsTo(() => Rental)
  rental!: Rental;

  @Column({ type: DataType.INTEGER, allowNull: false })
  count!: number;
}
