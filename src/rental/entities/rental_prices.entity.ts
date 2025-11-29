import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Rental } from './rental.entity';

@Table({
  tableName: 'rental_prices',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class RentalPrices extends Model {
  @Column({ type: DataType.INTEGER, allowNull: false })
  unitPrice!: number;

  @Column({ type: DataType.DATE, allowNull: false })
  effectiveDate!: string;

  @ForeignKey(() => Rental)
  @Column({ type: DataType.INTEGER, allowNull: false })
  rentalId!: number;

  @BelongsTo(() => Rental)
  rental!: Rental;
}
