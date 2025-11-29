import { Rental } from '@/rental/entities/rental.entity';
import {
  Table,
  Column,
  DataType,
  ForeignKey,
  Model,
  BelongsTo,
} from 'sequelize-typescript';
import { ESigner } from './e-signers.entity';

@Table({
  tableName: 'e-signatures',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class ESignature extends Model {
  @ForeignKey(() => Rental)
  @Column({ type: DataType.INTEGER, allowNull: false })
  rentalId!: number;

  @BelongsTo(() => Rental)
  rental!: Rental;

  @Column({ type: DataType.STRING(1024) })
  eSignatureProvider?: string;

  @Column({ type: DataType.STRING(1024) })
  eSignatureRequestId?: string;

  @Column({ type: DataType.BOOLEAN })
  isCompleted?: boolean;

  @ForeignKey(() => ESigner)
  @Column({ type: DataType.INTEGER, allowNull: false })
  eSignerId!: number;

  @BelongsTo(() => ESigner)
  eSigner!: ESigner;
}
