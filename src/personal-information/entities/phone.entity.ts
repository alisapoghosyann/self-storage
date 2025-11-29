import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { GlobalCompaniesPortalUsers } from '../../user/entities/global_companies_portal_users.entity';

@Table({
  tableName: 'phone_numbers',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class PhoneNumbers extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  phoneCountryCode!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  phoneNumber!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  extension!: string;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    field: 'sms_capable',
    defaultValue: true,
  })
  SMSCapable!: boolean;

  @ForeignKey(() => GlobalCompaniesPortalUsers)
  @Column({ type: DataType.INTEGER })
  globalCompaniesPortalUsersId!: number;

  @BelongsTo(() => GlobalCompaniesPortalUsers)
  globalCompaniesPortalUsers!: GlobalCompaniesPortalUsers;
}
