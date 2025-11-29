import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { FacilityWebsite } from './facility_website.entity';
import { Tenant } from '@/tenant/entities/tenant.entity';

@Table({
  tableName: 'company_website',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Website extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  url!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  recipientEmail!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  senderEmail!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  faviconImage!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  facilityLogo!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  landingLogo!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  fontFamily!: string;

  @Column({ type: DataType.INTEGER, allowNull: true })
  borderRadius!: number;

  @Column({ type: DataType.INTEGER, allowNull: true })
  borderWidth!: number;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  shadow!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  borderColor!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  primaryColor!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  secondaryColor!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  tertinaryColor!: string;

  @HasMany(() => FacilityWebsite)
  facilityWebsites!: FacilityWebsite[];

  @HasMany(() => Tenant)
  tenants!: Tenant[];
}
