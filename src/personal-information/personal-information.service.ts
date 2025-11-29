import { IAddress } from './interfaces/address.interface';
import { Injectable } from '@nestjs/common';
import { CompanyPhoneNumber } from './entities/company_phone_number.entity';
import { Address } from './entities/address.entity';
import { IPhoneNumber } from './interfaces/phone.interface';
import { Model, ModelStatic } from 'sequelize';
import {
  PersonalInfoModelTypeEnum,
  PersonalInfoTypeEnum,
} from './interfaces/company-info.interface';

@Injectable()
export class PersonalInformationService {
  async getPersonalInformationByModel(
    modelName: PersonalInfoModelTypeEnum,
    modelId: number,
    type: PersonalInfoTypeEnum
  ) {
    if (type === 'address') {
      return await Address.findAll({
        where: { modelName, modelId },
        attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      });
    } else {
      return await CompanyPhoneNumber.findAll({
        where: { modelName, modelId },
        attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      });
    }
  }

  async createPersonalInformation(
    modelName: PersonalInfoModelTypeEnum,
    modelId: number,
    informationData: IPhoneNumber | IAddress,
    type: PersonalInfoTypeEnum
  ) {
    if (type === 'address') {
      await Address.create({
        modelName,
        modelId,
        ...informationData,
      });
    } else if (type === 'phone') {
      await CompanyPhoneNumber.create({
        modelName,
        modelId,
        ...informationData,
      });
    }
  }

  async deletePersonalInformation(
    modelName: PersonalInfoModelTypeEnum,
    modelId: number,
    type: PersonalInfoTypeEnum
  ) {
    if (type === 'address') {
      await Address.destroy({
        where: {
          modelName,
          modelId,
        },
      });
    } else if (type === 'phone') {
      await CompanyPhoneNumber.destroy({
        where: {
          modelName,
          modelId,
        },
      });
    }
  }

  async setPersonalInformationForTenant(
    forModel: PersonalInfoModelTypeEnum,
    type: PersonalInfoTypeEnum,
    modelId: number,
    formData: IPhoneNumber[] | IAddress[]
  ) {
    const previous = await this.getPersonalInformationByModel(
      forModel,
      modelId,
      type
    );

    const ModelToUpdate: ModelStatic<Model> =
      type === 'address' ? Address : CompanyPhoneNumber;

    if (!previous || !previous.length) {
      await Promise.all(
        formData.map(async (data) => {
          await ModelToUpdate.create({
            modelName: forModel,
            modelId: modelId,
            ...data,
          });
        })
      );

      return;
    }

    const updateDataIds = formData.map((data: any) =>
      type === 'address' ? data.addressId : data.phoneId
    );

    const notIncludedData: any = [];

    formData.forEach((data: any) => {
      if (type === 'address') {
        const dataInPrevious = previous.find(
          (addressData: any) =>
            addressData.streetAddress === data.streetAddress &&
            addressData.city === data.city &&
            addressData.country === data.country &&
            addressData.state === data.state
        );

        if (!dataInPrevious) {
          notIncludedData.push(data);
        }
      } else {
        const dataInPrevious = previous.find(
          (phoneData: any) =>
            phoneData.extensions === data.extension &&
            phoneData.phoneNumber === data.phoneNumber &&
            phoneData.phoneCountryCode === data.phoneCountryCode
        );

        if (!dataInPrevious) {
          notIncludedData.push(data);
        }
      }
    });

    await Promise.all(
      previous.map(async (previousData) => {
        const existInUpdatedTypes = updateDataIds.includes(previousData.id);

        if (existInUpdatedTypes) {
          const updatePayload = formData.find((d: any) => {
            const idToMatch = type === 'address' ? d.addressId : d.phoneId;
            return idToMatch === previousData.id;
          });

          if (updatePayload) {
            await ModelToUpdate.update(updatePayload, {
              where: { id: previousData.id },
            });
          }
        } else {
          await this.deletePersonalInformationForTenant(
            ModelToUpdate,
            previousData.id
          );
        }
      })
    );

    await this.createPersonalInformationForTenant(
      forModel,
      type,
      modelId,
      notIncludedData
    );
  }

  async createPersonalInformationForTenant(
    forModel: PersonalInfoModelTypeEnum,
    type: PersonalInfoTypeEnum,
    modelId: number,
    formData: IPhoneNumber[] | IAddress[]
  ) {
    const ModelToUpdate: ModelStatic<Model> =
      type === 'address' ? Address : CompanyPhoneNumber;

    await Promise.all(
      formData.map(async (data: any) => {
        await ModelToUpdate.create({
          modelName: forModel,
          modelId: modelId,
          ...data,
        });
      })
    );
  }

  async deletePersonalInformationForTenant(
    ModelToUpdate: ModelStatic<Model>,
    id: number
  ) {
    await ModelToUpdate.destroy({ where: { id } });
  }

  async getTenantByPhoneNumbers(
    phoneNumbers: string[],
    tenantId?: number | undefined
  ) {
    const tenantIdExist = tenantId ? { modelId: tenantId } : {};
    const filteredData: any = {};
    await Promise.all(
      phoneNumbers.map(async (phoneNumberData: string) => {
        const [phoneCountryCode, phoneNumber] = phoneNumberData.split('_');

        const phoneExist = await CompanyPhoneNumber.findOne({
          where: {
            phoneNumber,
            phoneCountryCode,
            modelName: PersonalInfoModelTypeEnum.tenant,
            ...tenantIdExist,
          },
        });

        filteredData[phoneCountryCode + phoneNumber] = !!phoneExist;
      })
    );

    return filteredData;
  }
}
