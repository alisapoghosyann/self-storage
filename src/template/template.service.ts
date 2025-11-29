import {
  getS3Url,
  generateKeyForS3,
  getS3FileUrl,
} from '../data-handler/helpers/s3-keygen.helper';
import {
  DocumentTemplate,
  DocumentTemplateTypeEnum,
} from '@/template/entities/document-template.entity';
import { S3Service } from '../data-handler/s3.service';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DocumentTemplateFacilities } from './entities/document-template-facility';
import { DocumentTemplateVariable } from './entities/document-template-variables';
import { Op, WhereOptions } from 'sequelize';
import { Facility } from '@/facility/entities/facilities.entity';
import { RootNode } from './interfaces/editor-json.inteface';
import { CreateTemplateDocDto, EditTemplateDto } from './dtos/template.dto';
import {
  GetAllTemplatesQueryDto,
  SingleTemplateQueryDto,
} from './dtos/query.dto';
import { createWriteStream } from 'node:fs';

@Injectable()
export class TemplateService {
  constructor(
    private readonly dataHandlerService: DataHandlerService,
    private readonly s3Service: S3Service
  ) {}

  async createNewTemplate(
    docTemplate: Express.Multer.File,
    templateImage: Express.Multer.File,
    { variables, name, facilityIds, type }: CreateTemplateDocDto
  ) {
    const templateImageName = (
      await this.dataHandlerService.uploadData([templateImage], {
        addDate: true,
      })
    ).originalFileNames[0];

    const defaultTemplate = await DocumentTemplate.findOne({
      where: { type, isDefault: true },
    });

    const newTemplate = await DocumentTemplate.create({
      type,
      templateImage: templateImageName,
      name,
      isDefault: !defaultTemplate,
    });

    await this.dataHandlerService.uploadDocuments(
      [docTemplate],
      'doc_template',
      newTemplate.id,
      'docs'
    );

    await Promise.all(
      variables.map(async (variable) => {
        await DocumentTemplateVariable.create({
          name: variable,
          documentTemplateId: newTemplate.id,
        });
      })
    );

    await Promise.all(
      facilityIds.map(async (facilityId) => {
        await DocumentTemplateFacilities.create({
          documentTemplateId: newTemplate.id,
          facilityId,
        });
      })
    );

    return { message: 'template created' };
  }

  async updateTemplate(
    templateId: number,
    { variables, name, facilityIds, type }: EditTemplateDto,
    docTemplate?: Express.Multer.File,
    templateImage?: Express.Multer.File
  ) {
    const template = await DocumentTemplate.findByPk(templateId);

    if (!template) {
      throw new NotFoundException('Template not Found');
    }

    if (name) {
      template.name = name;
    }

    if (type) {
      template.type = type;
    }

    if (docTemplate) {
      if (!templateImage) {
        throw new BadRequestException('Template image requried');
      }

      await this.dataHandlerService.removeItemFromDBAndCloud(
        undefined,
        undefined,
        'doc_template',
        template.id
      );

      await this.dataHandlerService.uploadDocuments(
        [docTemplate],
        'doc_template',
        template.id,
        'docs'
      );

      await this.dataHandlerService.deleteMany([template.templateImage]);
      const imageName = (
        await this.dataHandlerService.uploadData([templateImage], {
          addDate: true,
        })
      ).originalFileNames[0];

      template.templateImage = imageName;
    }

    if (variables && variables.length) {
      const oldVariables: DocumentTemplateVariable[] =
        await DocumentTemplateVariable.findAll({
          where: { documentTemplateId: template.id },
        });

      const oldVariableNames = oldVariables.map((variable) => variable.name);
      const variablesToAdd = variables.filter(
        (newVar) => !oldVariableNames.includes(newVar)
      );

      const variablesToRemove = oldVariableNames.filter(
        (oldVar) => !variables.includes(oldVar)
      );

      if (variablesToRemove.length) {
        await DocumentTemplateVariable.destroy({
          where: {
            documentTemplateId: template.id,
            name: variablesToRemove,
          },
        });
      }

      if (variablesToAdd.length) {
        await DocumentTemplateVariable.bulkCreate(
          variablesToAdd.map((name) => ({
            documentTemplateId: template.id as number,
            name,
          }))
        );
      }
    }

    if (facilityIds && facilityIds.length) {
      const oldFacilities = await DocumentTemplateFacilities.findAll({
        where: { documentTemplateId: template.id },
      });

      const oldFacilityIds = oldFacilities.map(
        (facility) => facility.facilityId
      );
      const newFacilityIds = facilityIds;

      const facilitiesToRemove = oldFacilityIds.filter(
        (oldId) => !newFacilityIds.includes(oldId)
      );

      const facilitiesToAdd = newFacilityIds.filter(
        (newId) => !oldFacilityIds.includes(newId)
      );

      if (facilitiesToRemove.length) {
        await DocumentTemplateFacilities.destroy({
          where: {
            documentTemplateId: template.id,
            facilityId: facilitiesToRemove,
          },
        });
      }

      if (facilitiesToAdd.length) {
        await DocumentTemplateFacilities.bulkCreate(
          facilitiesToAdd.map((facilityId) => ({
            documentTemplateId: template.id as number,
            facilityId,
          }))
        );
      }
    }

    await template.save();

    return { message: 'template changed' };
  }

  async getTemplateDataById(
    templateId: number,
    { withJson }: SingleTemplateQueryDto
  ) {
    const template = await DocumentTemplate.findByPk(templateId, {
      include: [
        {
          model: DocumentTemplateFacilities,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [{ model: Facility }],
        },
        {
          model: DocumentTemplateVariable,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
      ],
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    const templateData = {
      id: template.id as number,
      type: template.type,
      name: template.name,
      templateImage: getS3FileUrl(template.templateImage),
      createdAt: template.createdAt as Date,
      updatedAt: template.updatedAt as Date,
      isDefault: template.isDefault,
      templateFacilities: template.documentTemplateFacilities.map(
        (facility) => ({
          name: facility.facility.name,
          id: facility.facility.id as number,
        })
      ),
      variables: template.documentTemplateVariables.map(
        (variable) => variable.name
      ),
    };

    if (!withJson) {
      return {
        jsonFile: null,
        ...templateData,
      };
    }

    const templateDataInfo = await this.dataHandlerService.getDocumentTemplate(
      template.id
    );

    if (!templateDataInfo) {
      throw new NotFoundException('Template data is missing');
    }

    const templateStream = await this.s3Service.readStream(
      templateDataInfo.fileName,
      'template'
    );

    const streamData = await new Promise((resolve, reject) => {
      let data = '';
      templateStream.streamBody.on('data', (chunk: Buffer | string) => {
        data += chunk.toString();
      });
      templateStream.streamBody.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (error: unknown) {
          if (error) reject(new Error('Failed to parse stream data as JSON'));
        }
      });
      templateStream.streamBody.on('error', (error) => {
        reject(error);
      });
    });

    return {
      jsonFile: streamData,
      ...templateData,
    };
  }

  async getAllTemplates({
    facilityIds,
    name,
    type,
    page = 1,
    pageSize = 10,
  }: GetAllTemplatesQueryDto) {
    const whereCondition: WhereOptions = {};
    const facilityCondition: WhereOptions = {};
    if (name) {
      whereCondition.name = { [Op.iLike]: `%${name}%` };
    }

    if (type) {
      whereCondition.type = type;
    }

    if (facilityIds && facilityIds.length > 0) {
      facilityCondition.id = { [Op.in]: facilityIds };
    }

    const offset = (page - 1) * pageSize;

    const { rows, count } = await DocumentTemplate.findAndCountAll({
      where: whereCondition,
      distinct: true,
      offset,
      limit: pageSize,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: DocumentTemplateFacilities,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [{ model: Facility, where: facilityCondition }],
        },
        {
          model: DocumentTemplateVariable,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
      ],
    });

    return {
      data: rows.map((item) => {
        return {
          id: item.id as number,
          type: item.type,
          name: item.name,
          templateImage: getS3Url(generateKeyForS3(item.templateImage, 'file')),
          createdAt: item.createdAt as Date,
          updatedAt: item.updatedAt as Date,
          isDefault: item.isDefault,
          facilities: item.documentTemplateFacilities.map((facility) => ({
            name: facility.facility.name,
            id: facility.facility.id as number,
          })),
          variables: item.documentTemplateVariables.map(
            (variable) => variable.name
          ),
        };
      }),
      total: count,
      currentPage: page,
      totalPages: Math.ceil(count / pageSize),
    };
  }

  async deleteTemplate(templateId: number) {
    const template = await DocumentTemplate.findByPk(templateId);

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    if (template.isDefault) {
      throw new BadRequestException(
        'Current tempalte is entered as Default, please change it before delete'
      );
    }

    await this.dataHandlerService.removeItemFromDBAndCloud(
      undefined,
      template.name
    );

    await template.destroy().catch((error) => {
      throw new ConflictException(`Failed to delete templates: ${error}`);
    });
  }

  async changeDefaultTemplate(
    templateId: number,
    type: DocumentTemplateTypeEnum
  ) {
    const defaultTemplateAfter = await DocumentTemplate.findByPk(templateId);

    if (!defaultTemplateAfter) {
      throw new NotFoundException('Template not found');
    }

    const defaultTemplateBefore = await DocumentTemplate.findOne({
      where: { isDefault: true, type },
    });

    if (defaultTemplateBefore) {
      await defaultTemplateBefore.update({ isDefault: false });
    }

    await defaultTemplateAfter.update({ isDefault: true });

    return { message: 'Default template changed' };
  }

  async getDefaultTemplateByType(type: DocumentTemplateTypeEnum): Promise<
    {
      jsonFile: { templateData: { root: RootNode } };
    } & ReturnType<DocumentTemplate['toJSON']>
  > {
    const defaultTemplate = await DocumentTemplate.findOne({
      where: { isDefault: true, type },
    });

    if (!defaultTemplate) {
      throw new NotFoundException('Default template not found');
    }

    const templateDataInfo = await this.dataHandlerService.getDocumentTemplate(
      defaultTemplate.id
    );

    if (!templateDataInfo) {
      throw new NotFoundException('Template data is missing');
    }

    const templateStream = await this.s3Service.readStream(
      templateDataInfo.fileName,
      'template'
    );

    // const streamData = await new Promise<{ templateData: { root: RootNode } }>(
    //   (resolve, reject) => {
    //     let data = '';
    //     templateStream.streamBody.on('data', (chunk: Buffer | string) => {
    //       data += chunk.toString();
    //     });
    //     templateStream.streamBody.on('end', () => {
    //       try {
    //         const jsonData = JSON.parse(data) as unknown as {
    //           templateData: { root: RootNode };
    //         };
    //         resolve(jsonData);
    //       } catch (error: unknown) {
    //         if (error) reject(new Error('Failed to parse stream data as JSON'));
    //       }
    //     });
    //     templateStream.streamBody.on('error', (error: Error) => {
    //       reject(error);
    //     });
    //   }
    // );
    const streamData = await new Promise<{ templateData: { root: RootNode } }>(
      (resolve, reject) => {
        let data = '';
        const writeStream = createWriteStream('example.json');

        templateStream.streamBody.on('data', (chunk: Buffer | string) => {
          const chunkStr = chunk.toString();
          data += chunkStr;
          writeStream.write(chunkStr); // write directly to file
        });

        templateStream.streamBody.on('end', () => {
          writeStream.end(); // close file
          try {
            const jsonData = JSON.parse(data) as {
              templateData: { root: RootNode };
            };
            resolve(jsonData);
          } catch {
            reject(new Error('Failed to parse stream data as JSON'));
          }
        });

        templateStream.streamBody.on('error', (error: Error) => {
          writeStream.end();
          reject(error);
        });
      }
    );

    const templateJSON: ReturnType<DocumentTemplate['toJSON']> =
      defaultTemplate.toJSON();

    console.log(streamData, 'STREAM DATA');

    return { ...templateJSON, jsonFile: streamData };
  }
}
