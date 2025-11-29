import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { TaxesFacilities } from './tax.facilities.entity';

@Table({
  tableName: 'taxes',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Tax extends Model {
  @Column({ type: DataType.STRING, allowNull: false })
  name!: string;

  @Column({ type: DataType.INTEGER, allowNull: true })
  feeRate!: number;

  @Column({ type: DataType.INTEGER, allowNull: true })
  merchandiseRate!: number;

  @Column({ type: DataType.INTEGER, allowNull: true })
  rentalRate!: number;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  description!: string;

  @HasMany(() => TaxesFacilities, { onDelete: 'CASCADE' })
  taxesFacilities!: TaxesFacilities[];
}
