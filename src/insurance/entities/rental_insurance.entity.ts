import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { InsuranceCompanyTiers } from './insurance_company_tiers.entity';
import { Rental } from '@/rental/entities/rental.entity';

@Table({
  tableName: 'rental_insurance',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class RentalInsurance extends Model {
  @ForeignKey(() => InsuranceCompanyTiers)
  @Column({ type: DataType.INTEGER, allowNull: false })
  insuranceCompanyTierId!: number;

  @BelongsTo(() => InsuranceCompanyTiers)
  insuranceCompanyTier!: InsuranceCompanyTiers;

  @ForeignKey(() => Rental)
  @Column({ type: DataType.INTEGER, allowNull: false })
  rentalId!: number;

  @BelongsTo(() => Rental)
  rental!: Rental;

  @Column({ type: DataType.INTEGER, allowNull: false })
  coverageAmount!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  premiumAmount!: number;

  @Column({ type: DataType.DATE, allowNull: false })
  startDate!: string;

  @Column({ type: DataType.DATE, allowNull: false })
  endDate!: string;
}
