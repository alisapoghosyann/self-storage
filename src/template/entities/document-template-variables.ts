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
  tableName: 'document_template_variables',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class DocumentTemplateVariable extends Model {
  @ForeignKey(() => DocumentTemplate)
  @Column({ type: DataType.INTEGER, allowNull: false })
  documentTemplateId!: number;

  @BelongsTo(() => DocumentTemplate)
  documentTemplate!: DocumentTemplate;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;
}
