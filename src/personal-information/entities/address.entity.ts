import { Column, DataType, Model, Table } from 'sequelize-typescript';
import { PersonalInfoModelTypeEnum } from '../interfaces/company-info.interface';

export enum AddressModelNameEnum {}

@Table({
  tableName: 'addresses',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Address extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  streetAddress!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  city!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  state!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  postalCode!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  country!: string;

  @Column({
    type: DataType.ENUM(...Object.values(PersonalInfoModelTypeEnum)),
    allowNull: true,
  })
  modelName!: PersonalInfoModelTypeEnum;

  @Column({ type: DataType.INTEGER, allowNull: true })
  modelId!: number;
}
