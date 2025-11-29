import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { FacilityUnitSize } from './facility_unit_sizes.entity';

@Table({
  tableName: 'unit_size',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class UnitSize extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @Column({ type: DataType.FLOAT, allowNull: false })
  min_size_sqft!: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  max_size_sqft!: number;

  @HasMany(() => FacilityUnitSize)
  facilityUnitSize!: FacilityUnitSize[];
}
