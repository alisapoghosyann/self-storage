import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  HasMany,
  Table,
  Index,
} from 'sequelize-typescript';
import { PortalUser } from '@/user/entities/portal_users.entity';
import { GlobalCompany } from '@/company/entities/global_companies.entity';
import { UserFacilityPermission } from './user_facility_permissions.entity';

@Table({
  tableName: 'user_facilities',
  paranoid: true,
  timestamps: true,
  underscored: true,
  indexes: [
    {
      name: 'idx_user_facilities_facility_id',
      fields: ['facility_id'],
    },
  ],
})
export class UserFacilities extends Model {
  @ForeignKey(() => PortalUser)
  @Column({ type: DataType.INTEGER, allowNull: false })
  portalUserId!: number;

  @ForeignKey(() => GlobalCompany)
  @Column({ type: DataType.INTEGER, allowNull: false })
  globalCompanyId!: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  facilityName!: string;

  @BelongsTo(() => PortalUser)
  portalUser!: PortalUser;

  @BelongsTo(() => GlobalCompany)
  globalCompany!: GlobalCompany;

  @HasMany(() => UserFacilityPermission, {
    onDelete: 'CASCADE',
  })
  userFacilityPermissions!: UserFacilityPermission[];
}
