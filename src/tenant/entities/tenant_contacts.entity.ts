import {
  Table,
  Column,
  Model,
  DataType,
  BelongsTo,
  ForeignKey,
} from 'sequelize-typescript';
import { Rental } from '@/rental/entities/rental.entity';

@Table({
  tableName: 'tenant_contacts',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class TenantContacts extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: true })
  firstName!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  lastName!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  email!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  note!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  accessCode!: string;

  @Column({ type: DataType.BOOLEAN, allowNull: true })
  allowAccess!: boolean;

  @ForeignKey(() => Rental)
  @Column({ type: DataType.INTEGER, allowNull: false })
  rentalId!: number;

  @BelongsTo(() => Rental)
  rental!: Rental;
}
