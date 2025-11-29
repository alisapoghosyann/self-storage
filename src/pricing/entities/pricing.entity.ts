import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { PricingGroup } from './pricing_group.entity';

@Table({
  tableName: 'pricing',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class Pricing extends Model {
  @Column({ type: DataType.DECIMAL })
  price!: number; // In cents

  @Column({
    type: DataType.STRING(1024),
    allowNull: false,
    defaultValue: 'USD',
  })
  currency!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  pricingPeriod!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  pricingPlatform!: string;

  @ForeignKey(() => PricingGroup)
  @Column({ type: DataType.INTEGER, allowNull: false })
  pricingGroupId!: number;

  @BelongsTo(() => PricingGroup)
  pricingGroup!: PricingGroup;
}
