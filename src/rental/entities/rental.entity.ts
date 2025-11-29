import { StoredVehicles } from '@/tenant/entities/stored_vehicles.entity';
import { Tenant } from '@/tenant/entities/tenant.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import {
  Table,
  Column,
  DataType,
  ForeignKey,
  Model,
  BelongsTo,
  HasMany,
  HasOne,
} from 'sequelize-typescript';
import { RentalMerchandise } from './rental_merchandise.entity';
import { RentalInsurance } from '@/insurance/entities/rental_insurance.entity';
import { TenantBusinessNames } from '@/tenant/entities/tenant-business-names.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { TenantContacts } from '@/tenant/entities/tenant_contacts.entity';
import { UnitPackageType } from '@/package/entities/package_type.entity';
import { ESignature } from '@/tenant/entities/e-signature/e-signature.entity';
import { Invoice } from '@/invoice/entities/invoice.entity';

export enum RentalStatusEnum {
  draft = 'draft',
  canceled = 'canceled',
  reserved = 'reserved',
  movedIn = 'movedIn',
  movedOut = 'movedOut',
}

@Table({
  tableName: 'rentals',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Rental extends Model {
  @ForeignKey(() => Tenant)
  @Column({ type: DataType.INTEGER, allowNull: false })
  tenantId!: number;

  @BelongsTo(() => Tenant)
  tenant!: Tenant;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;

  @ForeignKey(() => UnitPackageType)
  @Column({ type: DataType.INTEGER, allowNull: true })
  packageTypeId!: number;

  @BelongsTo(() => UnitPackageType)
  packageType!: UnitPackageType;

  @Column({ type: DataType.BOOLEAN, allowNull: true, defaultValue: false })
  isBusiness!: boolean;

  @ForeignKey(() => TenantBusinessNames)
  @Column({ type: DataType.INTEGER, allowNull: true })
  tenantBusinessNameId?: number;

  @BelongsTo(() => TenantBusinessNames)
  tenantBusinessNames!: TenantBusinessNames;

  @ForeignKey(() => StorageUnit)
  @Column({ type: DataType.INTEGER, allowNull: true })
  storageUnitId!: number;

  @BelongsTo(() => StorageUnit)
  storageUnit!: StorageUnit;

  @Column({ type: DataType.DATE, allowNull: true })
  scheduledMoveInDate?: Date;

  @Column({ type: DataType.DATE, allowNull: true })
  scheduledMoveOutDate?: Date;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  insuranceType?: string;

  @HasMany(() => StoredVehicles)
  storedVehicles!: StoredVehicles[];

  @HasMany(() => TenantContacts)
  tenantContacts!: TenantContacts[];

  @HasMany(() => RentalMerchandise)
  rentalMerchandise!: RentalMerchandise[];

  @HasMany(() => Invoice)
  invoices!: Invoice[];

  @Column({ type: DataType.ARRAY(DataType.STRING(1024)), allowNull: true })
  lienHolders?: string[];

  @HasMany(() => RentalInsurance)
  rentalInsurance!: RentalInsurance[];

  @Column({
    type: DataType.ENUM(...Object.values(RentalStatusEnum)),
    defaultValue: RentalStatusEnum.draft,
  })
  status!: RentalStatusEnum;

  @HasOne(() => ESignature, { onDelete: 'CASCADE' })
  eSignature!: ESignature;
}
