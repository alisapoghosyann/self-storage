import {
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
  BelongsTo,
  HasMany,
} from 'sequelize-typescript';
import { PortalUser } from './portal_users.entity';
import { GlobalCompany } from '@/company/entities/global_companies.entity';
import { PhoneNumbers } from '../../personal-information/entities/phone.entity';

export enum UsersStatusEnum {
  active = 'active',
  deactivated = 'deactivated',
  pending = 'pending',
}

@Table({
  tableName: 'global_companies_portal_users',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class GlobalCompaniesPortalUsers extends Model<GlobalCompaniesPortalUsers> {
  @ForeignKey(() => PortalUser)
  @Column({ type: DataType.INTEGER, allowNull: false })
  portalUserId!: number;

  @BelongsTo(() => PortalUser, { as: 'portalUser' })
  portalUser!: PortalUser;

  @Column({
    type: DataType.STRING(1024),
    allowNull: false,
    validate: {
      len: [1, 50],
    },
  })
  firstName!: string;

  @Column({
    type: DataType.STRING(1024),
    allowNull: true,
    validate: {
      len: [1, 50],
    },
  })
  lastName?: string;

  @ForeignKey(() => GlobalCompany)
  @Column({ type: DataType.INTEGER, allowNull: false })
  globalCompanyId!: number;

  @BelongsTo(() => GlobalCompany)
  globalCompany!: GlobalCompany;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  isCompanyAdmin!: boolean;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  defaultCompany!: boolean;

  @Column({
    type: DataType.ENUM(...Object.values(UsersStatusEnum)),
    allowNull: false,
  })
  status!: UsersStatusEnum;

  @Column({
    type: DataType.STRING(1024),
    allowNull: true,
    validate: {
      is: /^[A-Za-z\s-]+$/,
      len: [1, 100],
    },
  })
  jobTitle!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  profilePicture!: string;

  @HasMany(() => PhoneNumbers, { as: 'phoneNumbers' })
  phoneNumbers!: PhoneNumbers[];
}
