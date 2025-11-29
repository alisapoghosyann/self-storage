import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { PermissionCategory } from './permission_categories.entity';

@Table({
  tableName: 'permissions',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Permission extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @ForeignKey(() => PermissionCategory)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: 'permission_category_id',
  })
  permissionCategoryId!: number;

  @BelongsTo(() => PermissionCategory)
  permissionCategory!: PermissionCategory;
}
