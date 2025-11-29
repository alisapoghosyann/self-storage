import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  Table,
} from 'sequelize-typescript';
import { GlobalCompany } from './global_companies.entity';

@Table({
  tableName: 'global_company_websites',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class GlobalCompanyWebsites extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  domain!: string;

  @ForeignKey(() => GlobalCompany)
  @Column({ type: DataType.INTEGER, allowNull: false })
  globalCompanyId!: number;

  @BelongsTo(() => GlobalCompany)
  globalCompany!: GlobalCompany;
}
