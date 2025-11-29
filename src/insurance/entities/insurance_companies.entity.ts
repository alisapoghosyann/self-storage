import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { InsuranceCompanyTiers } from './insurance_company_tiers.entity';
import { FacilityInsurance } from './facility_insurance_companies.entity';

@Table({
  tableName: 'insurance_companies',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class InsuranceCompany extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @Column({ type: DataType.BOOLEAN, allowNull: false })
  isActive!: boolean;

  @Column({ type: DataType.BOOLEAN, defaultValue: false, allowNull: false })
  isCompanyDefault!: boolean;

  @HasMany(() => InsuranceCompanyTiers)
  insuranceCompanyTiers!: InsuranceCompanyTiers[];

  @HasMany(() => FacilityInsurance)
  facilityInsuranceCompanies!: FacilityInsurance[];
}
