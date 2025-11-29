import { Column, DataType, Model, Table } from 'sequelize-typescript';

export enum FileTypeEnum {
  json = 'application/json',
  pdf = 'application/pdf',
  doc = 'application/msword',
  csv = 'text/csv',
  txt = 'text/plain',
  png = 'image/png',
  jpg = 'image/jpeg',
  jpeg = 'image/jpeg',
  gif = 'image/gif',
  svg = 'image/svg+xml',
  zip = 'application/zip',
  rar = 'application/x-rar-compressed',
  tar = 'application/x-tar',
  mp3 = 'audio/mpeg',
  mp4 = 'video/mp4',
  avi = 'video/x-msvideo',
  mkv = 'video/x-matroska',
  webm = 'video/webm',
  unknown = 'application/octet-stream',
}

@Table({
  tableName: 'files',
  timestamps: true,
  paranoid: true,
  underscored: true,
})
export class CompanyFile extends Model {
  @Column({ type: DataType.STRING(1024), allowNull: false })
  fileName!: string;

  @Column({ type: DataType.STRING(1024), allowNull: true })
  fileUrl?: string;

  @Column({
    type: DataType.STRING(1024),
    allowNull: true,
  })
  fileType?: FileTypeEnum;

  @Column({ type: DataType.DOUBLE, allowNull: true })
  fileSize?: number;

  @Column({ type: DataType.STRING(1024), allowNull: false })
  modelName!: string;

  @Column({ type: DataType.INTEGER, allowNull: false })
  modelId!: number;
}
