import {
  Table,
  Column,
  DataType,
  Model,
  HasMany,
} from 'sequelize-typescript';
import { ESignature } from './e-signature.entity';

export enum ESignerStatusEnum {
  sent = 'sent',
  viewed = 'viewed',
  delivered = 'delivered',
  voided = 'voided',
  autoresponded = 'autoresponded',
  faxpending = 'faxpending',
  created = 'created',
  skipped = 'skipped',
  pending = 'pending',
  ignored = 'ignored',
  declined = 'declined',
  idCheckFailed = 'idCheckFailed',
  completed = 'completed',
}

@Table({
  tableName: 'e-signers',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class ESigner extends Model {
  @HasMany(() => ESignature)
  eSignature!: ESignature[];

  @Column({
    type: DataType.STRING(1024),
    allowNull: true,
    validate: {
      isEmail: true,
      len: [1, 255],
    },
  })
  eSignerEmail!: string;

  @Column({ type: DataType.STRING(1024) })
  eSignerName?: string;

  @Column({
    type: DataType.ENUM(...Object.values(ESignerStatusEnum)),
    allowNull: false,
  })
  eSignerStatus!: ESignerStatusEnum;

  @Column({ type: DataType.INTEGER, allowNull: false })
  eSignerId!: number;
}
