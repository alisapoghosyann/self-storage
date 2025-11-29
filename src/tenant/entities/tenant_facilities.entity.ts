import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Facility } from '@/facility/entities/facilities.entity';
import { Tenant } from './tenant.entity';

@Table({
  tableName: 'tenant_facilities',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class TenantFacilities extends Model {
  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => Tenant)
  @Column({ type: DataType.INTEGER, allowNull: false })
  tenantsId!: number;

  @BelongsTo(() => Tenant)
  tenants!: Tenant[];

  @Column({ type: DataType.STRING(1024), allowNull: true, defaultValue: null })
  status!: string | null;
}
