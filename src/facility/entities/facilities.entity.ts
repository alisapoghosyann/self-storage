import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { WorkingHours } from './working_hours.entity';
import { SocialMedia } from './social_media.entity';
import { FacilityUnitSize } from '@/unit/entities/facility_unit_sizes.entity';
import { FacilityFilters } from '@/filter/entities/facility_filters.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { FacilityInsurance } from '@/insurance/entities/facility_insurance_companies.entity';
import { FacilityPricing } from '@/pricing/entities/facility_pricing.entity';
import { Rental } from '@/rental/entities/rental.entity';
import { DocumentTemplateFacilities } from '@/template/entities/document-template-facility';
import { FacilityMerchandise } from '@/merchandise/entities/facility_merchandises.entity';
import { FacilityWebsite } from '@/website/entities/facility_website.entity';
import { PaymentTransaction } from '@/stripe/entities/transactions.entity';

@Table({
  tableName: 'facilities',
  timestamps: true,
  paranoid: true,
  underscored: true,
  indexes: [
    {
      name: 'idx_facility_name',
      fields: ['name'],
    },
  ],
})
export class Facility extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @HasMany(() => WorkingHours)
  workingHours!: WorkingHours[];

  @HasMany(() => SocialMedia)
  socialMedia!: SocialMedia[];

  @HasMany(() => StorageUnit)
  units!: StorageUnit[];

  @HasMany(() => FacilityFilters)
  facilityFilters!: FacilityFilters[];

  @HasMany(() => FacilityPricing)
  facilityPricing!: FacilityPricing[];

  @HasMany(() => DocumentTemplateFacilities)
  documentTemplateFacilities!: DocumentTemplateFacilities[];

  @HasMany(() => Rental)
  rentals!: Rental[];

  @HasMany(() => FacilityInsurance)
  facilityInsuranceCompanies!: FacilityInsurance[];

  @Column({ type: DataType.STRING(1024) })
  landingPageImageUrl?: string;

  @Column({ type: DataType.STRING(1024) })
  facilityLogoImageUrl?: string;

  @HasMany(() => FacilityUnitSize)
  facilityUnitSize!: FacilityUnitSize[];

  @HasMany(() => FacilityMerchandise)
  facilityMerchandises!: FacilityMerchandise[];

  @HasMany(() => FacilityWebsite)
  facilityWebsites!: FacilityWebsite[];

  @Column({ type: DataType.BOOLEAN, defaultValue: true })
  externalInsurance!: boolean;

  @Column({ type: DataType.BOOLEAN, defaultValue: true })
  declineInsurance!: boolean;

  @HasMany(() => PaymentTransaction)
  transactions!: PaymentTransaction[];
}
