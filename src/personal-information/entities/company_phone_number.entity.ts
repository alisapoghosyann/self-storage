import { Column, DataType, Model, Table } from 'sequelize-typescript';
import { PersonalInfoModelTypeEnum } from '../interfaces/company-info.interface';

@Table({
  tableName: 'company_phone_numbers',
  paranoid: true,
  timestamps: true,
  underscored: true,
})
export class CompanyPhoneNumber extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  phoneCountryCode!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  phoneNumber!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  extension!: string;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    field: 'sms_capable',
    defaultValue: true,
  })
  SMSCapable!: boolean;

  @Column({
    type: DataType.ENUM(...Object.values(PersonalInfoModelTypeEnum)),
    allowNull: true,
  })
  modelName!: PersonalInfoModelTypeEnum;

  @Column({ type: DataType.INTEGER, allowNull: false })
  modelId!: number;

  @Column({ type: DataType.BOOLEAN, allowNull: true })
  isPrimary!: boolean;
}
