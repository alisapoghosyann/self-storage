import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { InsuranceCompany } from './insurance_companies.entity';
import { Facility } from '@/facility/entities/facilities.entity';

@Table({
  tableName: 'facility_insurance_companies',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class FacilityInsurance extends Model {
  @ForeignKey(() => InsuranceCompany)
  @Column({ type: DataType.INTEGER, allowNull: false })
  insuranceCompanyId!: number;

  @BelongsTo(() => InsuranceCompany)
  insuranceCompany!: InsuranceCompany;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;
}
