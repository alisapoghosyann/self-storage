import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { GlobalCompaniesPortalUsers } from './global_companies_portal_users.entity';
import { UserFacilities } from '@/permission/entities/user_facilities.entity';

@Table({
  tableName: 'portal_users',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class PortalUser extends Model {
  public id!: number;
  @Column({
    type: DataType.STRING(1024),
    allowNull: false,
    validate: {
      isEmail: true,
    },
  })
  email!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  password!: string;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  })
  requirePasswordReset!: boolean;

  @Column({
    type: DataType.STRING(1024),
    allowNull: true,
    defaultValue: null,
  })
  refreshToken?: string | null;

  @Column({
    type: DataType.STRING(1024),
    allowNull: true,
    defaultValue: null,
  })
  resetToken?: string | null;

  @Column({
    type: DataType.STRING(1024),
    allowNull: true,
    defaultValue: null,
  })
  registerToken?: string | null;

  @HasMany(() => GlobalCompaniesPortalUsers, {
    onDelete: 'CASCADE',
    as: 'globalCompaniesPortalUsers',
  })
  companyConnections!: GlobalCompaniesPortalUsers[];

  @HasMany(() => UserFacilities, {
    onDelete: 'CASCADE',
    as: 'facilities',
  })
  facilities!: UserFacilities[];

  @HasMany(() => UserFacilities, {
    onDelete: 'CASCADE',
    as: 'fullFacilities',
  })
  fullFacilities!: UserFacilities[];
}
