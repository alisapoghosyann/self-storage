import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { Permission } from './permissions.entity';

@Table({
  tableName: 'permission_categories',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class PermissionCategory extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @HasMany(() => Permission, { as: 'permissions' })
  permissions!: Permission[];
}
