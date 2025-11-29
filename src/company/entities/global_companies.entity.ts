import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { GlobalCompaniesPortalUsers } from '@/user/entities/global_companies_portal_users.entity';
import { GlobalCompanyWebsites } from './global_companies_websites.entity';

export enum CurrencyEnum {
  USD = 'usd',
  EURO = 'eur',
}

@Table({
  tableName: 'global_companies',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class GlobalCompany extends Model {
  public id!: number;
  @Column({ type: DataType.STRING(1024), allowNull: false, unique: true })
  name!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false, unique: true })
  dbName!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  logo!: string | null;

  @HasMany(() => GlobalCompaniesPortalUsers, {
    onDelete: 'CASCADE',
  })
  globalCompaniesPortalUsers!: GlobalCompaniesPortalUsers[];

  @HasMany(() => GlobalCompanyWebsites, {
    onDelete: 'CASCADE',
  })
  companyWebsites!: GlobalCompanyWebsites[];

  @Column({
    type: DataType.ENUM(...Object.values(CurrencyEnum)),
    allowNull: false,
    defaultValue: CurrencyEnum.EURO,
  })
  currency!: CurrencyEnum;
}
