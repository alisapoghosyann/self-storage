import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  Table,
} from 'sequelize-typescript';
import { InsuranceCompany } from './insurance_companies.entity';
import { RentalInsurance } from './rental_insurance.entity';

@Table({
  tableName: 'insurance_company_tiers',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class InsuranceCompanyTiers extends Model {
  @Column({ type: DataType.INTEGER, allowNull: false })
  coverageAmount!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  premiumAmount!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  coveragePercentage!: number;

  @ForeignKey(() => InsuranceCompany)
  @Column({ type: DataType.INTEGER, allowNull: false })
  insuranceCompanyId!: number;

  @BelongsTo(() => InsuranceCompany)
  insuranceCompany!: InsuranceCompany;

  @HasMany(() => RentalInsurance)
  rentalInsurance!: RentalInsurance[];
}
