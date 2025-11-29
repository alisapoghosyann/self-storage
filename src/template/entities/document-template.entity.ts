import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { DocumentTemplateFacilities } from './document-template-facility';
import { DocumentTemplateVariable } from './document-template-variables';

export enum DocumentTemplateTypeEnum {
  agreement = 'agreement',
  billing = 'billing',
}

@Table({
  tableName: 'document_template',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class DocumentTemplate extends Model {
  @Column({
    type: DataType.ENUM(...Object.values(DocumentTemplateTypeEnum)),
    allowNull: false,
  })
  type?: DocumentTemplateTypeEnum;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  name!: string;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  templateImage!: string;

  @HasMany(() => DocumentTemplateFacilities, { onDelete: 'CASCADE' })
  documentTemplateFacilities!: DocumentTemplateFacilities[];

  @HasMany(() => DocumentTemplateVariable, { onDelete: 'CASCADE' })
  documentTemplateVariables!: DocumentTemplateVariable[];

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  isDefault!: boolean;
}
