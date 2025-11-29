import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { FacilityMerchandise } from './facility_merchandises.entity';
import { RentalMerchandise } from '@/rental/entities/rental_merchandise.entity';

@Table({
  tableName: 'merchandises',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Merchandises extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  merchandiseImageUrl!: string;

  @HasMany(() => FacilityMerchandise)
  facilityMerchandises!: FacilityMerchandise[];

  @HasMany(() => RentalMerchandise)
  rentalMerchandise!: RentalMerchandise[];
}
