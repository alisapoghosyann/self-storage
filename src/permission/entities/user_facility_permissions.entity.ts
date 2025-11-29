import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Permission } from './permissions.entity';
import { UserFacilities } from './user_facilities.entity';

@Table({
  tableName: 'user_facility_permissions',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class UserFacilityPermission extends Model {
  @ForeignKey(() => UserFacilities)
  @Column({ type: DataType.INTEGER, allowNull: false })
  userFacilitiesId!: number;

  @ForeignKey(() => Permission)
  @Column({ type: DataType.INTEGER, allowNull: false })
  permissionId!: number;

  @BelongsTo(() => UserFacilities)
  userFacilities!: UserFacilities;

  @BelongsTo(() => Permission)
  permission!: Permission;
}
