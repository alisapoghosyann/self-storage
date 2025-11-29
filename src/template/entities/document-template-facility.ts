import { Facility } from '@/facility/entities/facilities.entity';
import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { DocumentTemplate } from './document-template.entity';
@Table({
  tableName: 'document_templates_facilities',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class DocumentTemplateFacilities extends Model {
  @ForeignKey(() => DocumentTemplate)
  @Column({ type: DataType.INTEGER, allowNull: false })
  documentTemplateId!: number;

  @BelongsTo(() => DocumentTemplate)
  documentTemplate!: DocumentTemplate;

  @ForeignKey(() => Facility)
  @Column({ type: DataType.INTEGER, allowNull: false })
  facilityId!: number;

  @BelongsTo(() => Facility)
  facility!: Facility;
}
