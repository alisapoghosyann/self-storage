import { getS3FileUrl } from '@/data-handler/helpers/s3-keygen.helper';
import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Tenant } from './entities/tenant.entity';
import { UserCompanyService } from '@/user/user-company.service';
import {
  IChangePassword,
  IChangeTenant,
  IChangeTenantContact,
  IForgot,
  IVerifyOtp,
} from './interfaces/tenant.interface';
import { PersonalInformationService } from '@/personal-information/personal-information.service';
import { RentalService } from '@/rental/rental.service';
import { TenantBusinessNames } from './entities/tenant-business-names.entity';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import { TenantContacts } from './entities/tenant_contacts.entity';
import { TwilioService } from '@/twilio/twilio.service';
import { MailService } from '@/mail/mail.service';
import { TemplateService } from '@/template/template.service';
import { AnvilService } from '@/anvil/anvil.service';
import { Rental } from '@/rental/entities/rental.entity';
import { generatePdfFromJson } from '@/template/helpers/tiptap-to-pdf.helper';
import { WebsiteService } from '@/website/website.service';
import { Response } from 'express';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { FacilityService } from '@/facility/facility.service';
import { PermissionService } from '@/permission/permission.service';
import { Op } from 'sequelize';
import { TenantFacilities } from './entities/tenant_facilities.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { AddOrChangeVerificationDto } from './dtos/verification.dto';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import {
  cookieExpTimes,
  ExpirationTimes,
} from '@/auth/constants/exp-times.enum';
import { ConfigService } from '@nestjs/config';
import { Website } from '@/website/entities/website.entity';
import { FacilityWebsite } from '@/website/entities/facility_website.entity';
import { IRequestUser } from '@/auth/interfaces/request-user.type';
import { DocumentTemplateTypeEnum } from '@/template/entities/document-template.entity';
import {
  PersonalInfoModelTypeEnum,
  PersonalInfoTypeEnum,
} from '@/personal-information/interfaces/company-info.interface';
import { TenantGetAllQueryDto } from './dtos/query.dto';
import { CreateTenantDto, EditTenantDto } from './tenant.dto';
import { UserRoleEnum } from '@/user/user.type';
import { Address } from '@/personal-information/entities/address.entity';
import { CompanyPhoneNumber } from '@/personal-information/entities/company_phone_number.entity';
import { writeFile } from 'node:fs';

@Injectable()
export class TenantService {
  private accessSecretKey: string;
  private refreshSecretKey: string;
  constructor(
    @Inject(forwardRef(() => UserCompanyService))
    private readonly userCompanyService: UserCompanyService,
    private readonly personalInformationService: PersonalInformationService,
    private readonly rentalService: RentalService,
    private readonly dataHandlerService: DataHandlerService,
    private readonly twilioService: TwilioService,
    private readonly mailService: MailService,
    private readonly documentService: TemplateService,
    private readonly anvilService: AnvilService,
    private readonly websiteService: WebsiteService,
    private readonly facilityService: FacilityService,
    @Inject(forwardRef(() => PermissionService))
    private readonly permissionService: PermissionService,
    private readonly configService: ConfigService
  ) {
    this.accessSecretKey =
      this.configService.get<string>('TOKEN.accessSecret') || '';

    this.refreshSecretKey =
      this.configService.get<string>('TOKEN.refreshSecret') || '';
  }

  async create({
    firstName,
    lastName,
    phoneNumbers,
    addresses,
    isBusiness,
    business,
    email,
    facilityIds,
  }: CreateTenantDto) {
    console.log(1);
    const isAvailable =
      await this.websiteService.isAvailableForEnteredFacilities(facilityIds);

    if (!isAvailable) {
      throw new BadRequestException(
        'One or more of the selected facilities do not have an associated website.'
      );
    }

    console.log(2);
    const existingTenant = await Tenant.findOne({
      where: {
        email,
      },
      include: [
        {
          model: TenantFacilities,
          where: {
            facilityId: {
              [Op.in]: facilityIds,
            },
          },
        },
      ],
    });

    if (existingTenant) {
      throw new BadRequestException(
        'A tenant is already associated with one of the specified facilities'
      );
    }
    console.log(3);

    const newTenant = await Tenant.create({ firstName, lastName, email });

    console.log(3.5);
    await this.personalInformationService.setPersonalInformationForTenant(
      PersonalInfoModelTypeEnum.tenant_info,
      PersonalInfoTypeEnum.address,
      newTenant.id,
      addresses
    );
    console.log(4);

    await this.personalInformationService.setPersonalInformationForTenant(
      PersonalInfoModelTypeEnum.tenant_info,
      PersonalInfoTypeEnum.phone,
      newTenant.id,
      phoneNumbers
    );

    if (isBusiness && business) {
      await TenantBusinessNames.create({
        businnessName: business.name,
        tenantId: newTenant.id,
      });
    }
    console.log(5);

    return {
      message: 'Created',
      tenantId: newTenant.id,
    };
  }

  async edit(
    {
      lastName,
      firstName,
      removeAddressIds,
      removeBusinessNameIds,
      removePhoneIds,
      email,
      isBusiness,
      business,
      facilityIds,
      addresses,
      phoneNumbers,
    }: EditTenantDto,
    tenantId: number,
    { role }: IRequestUser
  ) {
    const tenant = await Tenant.findByPk(tenantId, {
      include: {
        model: Website,
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    let updatedTenantFacilities: number[] = [];
    if (facilityIds && role !== UserRoleEnum.USER) {
      updatedTenantFacilities = await this.updateTenantFacilities(
        facilityIds,
        tenant.id
      );
    }

    if (addresses) {
      await this.personalInformationService.createPersonalInformationForTenant(
        PersonalInfoModelTypeEnum.tenant_info,
        PersonalInfoTypeEnum.address,
        tenant.id,
        addresses
      );
    }

    if (phoneNumbers) {
      await this.personalInformationService.createPersonalInformationForTenant(
        PersonalInfoModelTypeEnum.tenant_info,
        PersonalInfoTypeEnum.phone,
        tenant.id,
        phoneNumbers
      );
    }

    if (removeAddressIds) {
      await Promise.all(
        removeAddressIds.map(async (id) => {
          await this.personalInformationService.deletePersonalInformationForTenant(
            Address,
            id
          );
        })
      );
    }

    if (removePhoneIds) {
      await Promise.all(
        removePhoneIds.map(async (id) => {
          await this.personalInformationService.deletePersonalInformationForTenant(
            CompanyPhoneNumber,
            id
          );
        })
      );
    }

    if (firstName || lastName || email || isBusiness) {
      const otherExistingTenant = await Tenant.findOne({
        where: {
          id: {
            [Op.ne]: tenant.id,
            email,
          },
        },
        include: {
          model: Website,
          where: {
            id: tenant.companyWebsiteId,
          },
        },
      });

      if (otherExistingTenant) {
        throw new ConflictException(
          'Entered email address is using from another tenant'
        );
      }

      await tenant.update({
        firstName: firstName || tenant.firstName,
        lastName: lastName || tenant.lastName,
        email: email || tenant.email,
      });
    }
  }

  async updateTenantFacilities(faciltiyIds: number[], tenantId: number) {
    const tenantFacilities = await TenantFacilities.findAll({
      where: {
        tenantId,
      },
    });

    const notIncFacilitites: number[] = [];
    const incFacilities: number[] = [];
    tenantFacilities.forEach(({ facilityId }) => {
      if (faciltiyIds.includes(facilityId)) {
        incFacilities.push(facilityId);
      } else {
        notIncFacilitites.push(facilityId);
      }
    });

    const newFacilityIds = faciltiyIds
      .map((facilityId) =>
        !incFacilities.includes(facilityId) ? facilityId : undefined
      )
      .filter(Boolean) as number[];

    await Promise.all(
      newFacilityIds.map(async (facilityId) => {
        await TenantFacilities.create({
          facilityId,
          tenantId,
        });
      })
    );

    await Promise.all(
      notIncFacilitites.map(async (fId) => {
        await TenantFacilities.destroy({
          where: {
            facilityId: fId,
          },
        });
      })
    );

    return Array.from(new Set([...incFacilities, ...newFacilityIds]));
  }

  async getTenantByEnteredEmail(
    email: string,
    facilityId: number,
    isForAuth: boolean = false
  ) {
    try {
      const webSite =
        await this.websiteService.getWebSiteByFacilityId(facilityId);

      const tenant = await Tenant.findOne({
        where: { email, companyWebsiteId: +webSite.id },
        attributes: { exclude: ['createdAt', 'deletedAt', 'updatedAt'] },
      });

      if (!tenant) {
        return null;
      }

      if (isForAuth) {
        return tenant;
      }

      const fullData: any = {};

      if (tenant) {
        fullData.phoneNumbers =
          (await this.personalInformationService.getPersonalInformationByModel(
            PersonalInfoModelTypeEnum.tenant_info,
            tenant.id,
            PersonalInfoTypeEnum.phone
          )) || [];

        fullData.addresses =
          (await this.personalInformationService.getPersonalInformationByModel(
            PersonalInfoModelTypeEnum.tenant_info,
            tenant.id,
            PersonalInfoTypeEnum.address
          )) || [];

        fullData.businessNames = await this.getBusinessNamesByTenantId(
          tenant.id || []
        );
      }
      return { ...tenant?.toJSON(), ...fullData, websiteId: +webSite.id };
    } catch (error: unknown) {
      if (error) return null;
    }
  }

  async getTenantContactByEnteredEmail(email: string, setFullData = false) {
    const tenantContact = await TenantContacts.findOne({
      where: { email },
      attributes: { exclude: ['createdAt', 'deletedAt', 'updatedAt'] },
    });

    const fullData: any = {};

    if (setFullData && tenantContact) {
      fullData.phoneNumbers =
        await this.personalInformationService.getPersonalInformationByModel(
          PersonalInfoModelTypeEnum.tenant_contacts,
          tenantContact.id,
          PersonalInfoTypeEnum.phone
        );

      fullData.addresses =
        await this.personalInformationService.getPersonalInformationByModel(
          PersonalInfoModelTypeEnum.tenant_contacts,
          tenantContact.id,
          PersonalInfoTypeEnum.address
        );
    }

    return setFullData
      ? tenantContact && { ...tenantContact.dataValues, ...fullData }
      : tenantContact;
  }

  async checkExistenceByPhoneNumbers(
    phoneNumbers: string[],
    tenantId?: number
  ) {
    if (!phoneNumbers.length && phoneNumbers.some((number) => !number)) {
      throw new BadRequestException('Sent data is wrong');
    }

    return this.personalInformationService.getTenantByPhoneNumbers(
      phoneNumbers,
      tenantId
    );
  }

  async createTenantOrGet(
    payload: IChangeTenant,
    fromTenantSide: boolean,
    isFromRegister: boolean
  ) {
    if (isFromRegister && payload.password !== payload.passwordConfirm) {
      return {
        message: 'Password and confirm password not equal',
      };
    }
    console.log('1t');

    const existingTenant = await this.getTenantByEnteredEmail(
      payload.email,
      payload.facilityId
    );

    if (!isFromRegister && existingTenant) {
      return fromTenantSide
        ? { message: 'Tenant Already exist', data: existingTenant }
        : {
            message: 'Tenant Already exist',
            data: {
              ...existingTenant,
              rentalId: (
                await this.rentalService.changeRentalByTenant(
                  existingTenant.id,
                  payload.isBusiness,
                  payload.business || {},
                  undefined,
                  payload.facilityId
                )
              ).rentalId,
            },
          };
    } else if (isFromRegister && existingTenant) {
      await this.forgotTenantPassword({
        facilityId: payload.facilityId,
        email: payload.email,
      });
      return {
        message: 'Tenant Already exist',
      };
    }
    console.log('2t');

    const companyWebsite = await this.websiteService.getWebSiteByFacilityId(
      payload.facilityId
    );

    const newTenant = await Tenant.create({
      firstName: payload.firstName || null,
      lastName: payload.lastName || null,
      email: payload.email,
      companyWebsiteId: companyWebsite.id,
    });

    let hashedPassword = '';
    if (payload.password) {
      hashedPassword = await bcrypt.hash(payload.password, 10);
      newTenant.password = hashedPassword;
      newTenant.save();
    }
    console.log('3t');

    await TenantFacilities.create({
      facilityId: payload.facilityId,
      tenantsId: newTenant.id,
    });

    console.log('1s');

    if (payload.addresses && payload.addresses.length) {
      await this.personalInformationService.setPersonalInformationForTenant(
        PersonalInfoModelTypeEnum.tenant_info,
        PersonalInfoTypeEnum.address,
        newTenant.id,
        payload.addresses as any
      );
    }
    console.log('2s');

    if (payload.phoneNumbers && payload.phoneNumbers.length) {
      await this.personalInformationService.setPersonalInformationForTenant(
        PersonalInfoModelTypeEnum.tenant_info,
        PersonalInfoTypeEnum.phone,
        newTenant.id,
        payload.phoneNumbers as any
      );
    }
    console.log('3s');

    const result: any = {
      message: 'Tenant Created',
      tenantId: newTenant.id,
    };

    if (!fromTenantSide) {
      // if (newTenant) {
      //   result.rentalId = (
      //     await this.rentalService.changeRentalByTenant(
      //       newTenant.id,
      //       payload.isBusiness,
      //       payload.business || {},
      //       undefined,
      //       payload.facilityId
      //     )
      //   ).rentalId;
      // }
    }

    return result;
  }

  async updateTenant(
    payload: IChangeTenant,
    tenantId: number,
    rentalId: number | undefined,
    fromTenantSide: boolean
  ) {
    const tenant = await Tenant.findByPk(tenantId, {
      include: { model: TenantFacilities },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant Not Found');
    }

    await tenant.update({
      firstName: payload.firstName || tenant.firstName,
      lastName: payload.lastName || tenant.lastName,
      email: payload.email || tenant.email,
    });

    if (payload.facilityId) {
      const existingFacility = tenant.tenantFacilities.find(
        (tenantFacility) => tenantFacility.id === payload.facilityId
      );

      if (!existingFacility) {
        await TenantFacilities.create({
          facilityId: payload.facilityId,
          tenantsId: tenant.id,
        });
      }
    }

    if (payload.addresses && payload.addresses.length) {
      await this.personalInformationService.setPersonalInformationForTenant(
        PersonalInfoModelTypeEnum.tenant_info,
        PersonalInfoTypeEnum.address,
        tenant.id,
        payload.addresses as any
      );
    }

    if (payload.phoneNumbers && payload.phoneNumbers.length) {
      await this.personalInformationService.setPersonalInformationForTenant(
        PersonalInfoModelTypeEnum.tenant_info,
        PersonalInfoTypeEnum.phone,
        tenant.id,
        payload.phoneNumbers as any
      );
    }

    const result: any = {
      message: 'changed',
      tenantId: tenant?.id,
    };

    if (!fromTenantSide) {
      if (tenantId) {
        result.rentalId = (
          await this.rentalService.changeRentalByTenant(
            tenantId,
            payload.isBusiness,
            payload.business || {},
            rentalId,
            payload.facilityId
          )
        ).rentalId;
      }
    }

    return result;
  }

  async getAll(
    { name, facilityIds, page, pageSize, type }: TenantGetAllQueryDto,
    { email, userId }: IRequestUser,
    companyId: number
  ) {
    let facilityList: any = [];
    let keysWithView: number[] = [];

    const isAdmin = await this.userCompanyService.isAdmin({
      email,
      companyUserId: userId,
    });

    if (isAdmin) {
      facilityList = await this.facilityService.getFacilitiesForAdmin();
    } else {
      facilityList = await this.permissionService.getUserFacilitiesByStage(
        email,
        'Tenant',
        companyId
      );

      keysWithView = facilityList
        .filter((facility: { permissions: string[] }) =>
          facility.permissions.includes('Tenant View')
        )
        .map((facility: { id: number }) => facility.id);
    }

    const facilityWhereCondition: any = {};
    if (facilityIds && facilityIds.length) {
      const filteredFacilityIds = isAdmin
        ? facilityIds
        : facilityIds.filter((id) => keysWithView.includes(id));

      facilityWhereCondition[Op.or] = [
        { id: { [Op.in]: filteredFacilityIds } },
      ];
    }
    const whereCondition: any = {};

    if (name) {
      whereCondition[Op.or] = [
        { firstName: { [Op.iLike]: `%${name}%` } },
        { lastName: { [Op.iLike]: `%${name}%` } },
      ];
    }

    const count = await Tenant.count({
      where: whereCondition,
      distinct: true,
      include: [
        {
          model: TenantFacilities,
          required: true,
          include: [
            {
              model: Facility,
              as: 'facility',
              where: facilityWhereCondition,
              required: true,
            },
          ],
        },
      ],
    });

    const offset = ((page || 1) - 1) * (pageSize || 10);
    const rows = await Tenant.findAll({
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
      include: [
        {
          required: false,
          model: Rental,
          as: 'rental',
          attributes: {
            exclude: ['createdAt', 'updatedAt', 'deletedAt'],
          },
          include: [
            {
              model: StorageUnit,
            },
          ],
          order: [['createdAt', 'DESC']],
          separate: true,
          limit: type === 'tenant' ? undefined : 1,
        },
        {
          model: TenantBusinessNames,
          attributes: ['id', 'businessName'],
        },
        {
          model: TenantFacilities,
          include: [
            {
              model: Facility,
              where: facilityWhereCondition,
            },
          ],
        },
      ],
      offset,
      limit: pageSize || 10,
    });

    if (!rows.length) {
      return {
        data: [],
        total: count,
        currentPage: Number(page),
        totalPages: Math.ceil(count / (pageSize || 10)),
        facilityList,
      };
    }

    const ids = rows.map((item) => item.id);
    const newData = await Tenant.findAndCountAll({
      where: { id: { [Op.in]: ids } },
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
      include: [
        {
          required: false,
          model: Rental,
          attributes: {
            exclude: ['updatedAt', 'deletedAt'],
          },
          include: [{ model: StorageUnit }],
          order: [['createdAt', 'DESC']],
          separate: true,
          limit: type === 'tenant' ? undefined : 1,
        },
        {
          model: TenantBusinessNames,
          attributes: ['id', 'businessName'],
        },
        {
          model: TenantFacilities,
          required: true,
          include: [
            {
              model: Facility,
              as: 'facility',
            },
          ],
        },
      ],
    });

    const data = await Promise.all(
      rows.map(
        async (
          { id, email, firstName, lastName, dateOfBirth, updatedAt, rental },
          index
        ) => {
          const fullFacilities = newData.rows[index].tenantFacilities;

          const filteredFullFacilities = !isAdmin
            ? fullFacilities.filter((fullFacility) => {
                return keysWithView.find((facilityId: number) => {
                  return fullFacility.facility.id === facilityId;
                });
              })
            : fullFacilities;

          const phoneNumbers =
            await this.personalInformationService.getPersonalInformationByModel(
              PersonalInfoModelTypeEnum.tenant_info,
              id,
              PersonalInfoTypeEnum.phone
            );

          return {
            id,
            email,
            firstName,
            lastName,
            dateOfBirth,
            updatedAt,
            phoneNumbers,
            inUse: !!rental.length,
            rentals: rental,
            hasMoreFacilities:
              !isAdmin &&
              filteredFullFacilities.length !== fullFacilities.length,
            tenantFacilities: filteredFullFacilities,
          };
        }
      )
    );

    return {
      data: data,
      total: count,
      currentPage: page || 1,
      totalPages: Math.ceil(count / (pageSize || 10)),
      facilityList,
    };
  }

  async getById(tenantId: number) {
    const tenant = await Tenant.findByPk(tenantId, {
      paranoid: true,
      include: [
        {
          model: TenantFacilities,
          include: [{ model: Facility, attributes: ['name', 'id'] }],
        },
        {
          model: TenantBusinessNames,
        },
      ],
      attributes: { exclude: ['updatedAt', 'deletedAt'] },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not Found');
    }

    const addresses =
      await this.personalInformationService.getPersonalInformationByModel(
        PersonalInfoModelTypeEnum.tenant_info,
        tenantId,
        PersonalInfoTypeEnum.address
      );

    const phoneNumbers =
      await this.personalInformationService.getPersonalInformationByModel(
        PersonalInfoModelTypeEnum.tenant_info,
        tenantId,
        PersonalInfoTypeEnum.phone
      );

    const getAge = (fromDate: Date) => {
      const today = new Date();
      let age = today.getFullYear() - fromDate.getFullYear();
      const m = today.getMonth() - fromDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < fromDate.getDate())) {
        age--;
      }
      return age;
    };

    const yearsOld = getAge(new Date(tenant.dateOfBirth));
    const yearsRegistered = getAge(new Date(tenant.createdAt));

    return {
      ...tenant.dataValues,
      phoneNumbers,
      addresses,
      yearsOld,
      yearsRegistered,
    };
  }

  async getBusinessNamesByTenantId(tenantId: number) {
    const businessNames = await TenantBusinessNames.findAll({
      where: { tenantId },
      attributes: ['id', 'businessName'],
    });

    return businessNames;
  }

  async deleteById(tenantId: number, res: Response) {
    const tenant = await Tenant.findByPk(tenantId, {
      include: [{ model: Rental }],
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    if (tenant.rental.length) {
      const connectedModels: { rentals?: any } = {};
      const filteredRentals = tenant.rental.map((e) => e.dataValues);

      if (filteredRentals.length) {
        connectedModels.rentals = filteredRentals;
      }

      return res.status(409).json({
        message: 'Tenant is used in other models',
        ...(Object.keys(connectedModels).length && { connectedModels }),
      });
    }

    await tenant.destroy().catch((error) => {
      Logger.error('Error when deleting tenant', error);
      throw new ConflictException('Error during tenant deletion');
    });
  }

  async setTenantVerification(
    tenantId: number,
    payload: AddOrChangeVerificationDto,
    documents?: Express.Multer.File[]
  ) {
    const tenant = await Tenant.findByPk(tenantId);

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    await tenant.update({
      dateOfBirth: payload.dateOfBirth || tenant.dateOfBirth,
      verificationType: payload.verificationType || tenant.verificationType,
    });

    if (payload.documentsToRemove && payload.documentsToRemove.length) {
      await Promise.all(
        payload.documentsToRemove.map(async (documentId: number) => {
          await this.dataHandlerService.removeItemFromDBAndCloud(documentId);
        })
      );
    }

    let newDocumentData: { name: string; id: number }[] = [];
    if (documents && documents.length) {
      newDocumentData = await this.dataHandlerService.uploadDocuments(
        documents,
        'tenant',
        tenantId,
        'verified_doc'
      );
    }

    if (payload.isForNextStep) {
      if (tenant.verificationType === 'Manual') {
        const tenantDocuments =
          await this.dataHandlerService.getTenantDocuments(tenantId);

        if (!tenantDocuments.length) {
          throw new BadRequestException(
            'Tenant need to upload documents for entered document type '
          );
        }
      } else if (
        tenant.verificationType === 'Automated' &&
        !tenant.automatedVerificationId
      ) {
        throw new BadRequestException(
          'Tenant Automated verification is not ended.'
        );
      }
    }

    return {
      message: 'updated',
      newDocumentData,
    };
  }

  async getVerificationData(tenantId: number) {
    const tenant = await Tenant.findByPk(tenantId);

    if (!tenant) {
      throw new NotFoundException('Tenant Not Found');
    }

    const tenantDocuments =
      await this.dataHandlerService.getTenantDocuments(tenantId);

    return {
      verificationType: tenant.verificationType,
      automatedVerificationId: tenant.automatedVerificationId,
      dateOfBirth: tenant.dateOfBirth,
      documents: tenantDocuments.map((document) => ({
        name: document.fileName,
        id: document.id,
        documentSize: document.fileSize,
      })),
    };
  }

  async updateOrCreateContact(
    contacts: IChangeTenantContact[],
    rentalId: number
  ) {
    const rental = await Rental.findByPk(rentalId);
    if (!rental) {
      throw new Error(`Rental with id ${rentalId} does not exist.`);
    }

    const contactPromises = contacts.map(async (contact) => {
      const {
        email,
        firstName,
        lastName,
        note,
        accessCode,
        allowAccess,
        addresses,
        phoneNumbers,
      } = contact;

      let tenantContact = rental.id
        ? await TenantContacts.findByPk(rental.id)
        : email
          ? await this.getTenantContactByEnteredEmail(email)
          : null;

      if (!tenantContact) {
        tenantContact = await TenantContacts.create({
          rentalId: rental.id,
          firstName: firstName || null,
          lastName: lastName || null,
          email: email || null,
          note: note || null,
          accessCode: accessCode || null,
          allowAccess: allowAccess || false,
        });
      } else {
        await tenantContact.update({
          firstName: firstName ?? tenantContact.firstName,
          lastName: lastName ?? tenantContact.lastName,
          email: email ?? tenantContact.email,
          note: note ?? tenantContact.note,
          accessCode: accessCode ?? tenantContact.accessCode,
          allowAccess: allowAccess ?? tenantContact.allowAccess,
        });
      }

      const tenantContactId = tenantContact.id;

      await Promise.all([
        addresses &&
          this.personalInformationService.setPersonalInformationForTenant(
            PersonalInfoModelTypeEnum.tenant_contacts,
            PersonalInfoTypeEnum.address,
            tenantContactId,
            addresses as any
          ),
        phoneNumbers &&
          this.personalInformationService.setPersonalInformationForTenant(
            PersonalInfoModelTypeEnum.tenant_contacts,
            PersonalInfoTypeEnum.phone,
            tenantContactId,
            phoneNumbers
          ),
      ]);

      return tenantContactId;
    });

    const contactIds = await Promise.all(contactPromises);

    return {
      message: 'changed',
      contacts: contactIds,
    };
  }

  async getUploadUrl(tenantId: number, companyId: number) {
    return this.dataHandlerService.createUploadUrl(
      'tenant',
      tenantId,
      companyId
    );
  }

  async uploadDocumentsByHashData(
    hash: string,
    documents: Express.Multer.File[]
  ) {
    const decodedUrl = await this.dataHandlerService.parseUploadUrl(hash);

    if (!decodedUrl) {
      throw new BadRequestException('Token expired or Wrong');
    }

    const { modelId } = decodedUrl;
    await this.dataHandlerService.uploadDocuments(
      documents,
      'tenant',
      modelId,
      'verified_doc'
    );
  }

  async changeAutomatedVerificationStatus(
    tenantId: number,
    verificationId: string | null
  ) {
    const tenant = await Tenant.findByPk(tenantId);

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    await tenant.update({ automatedVerificationId: verificationId });

    return { message: 'status changed' };
  }

  async sendUploadUrl(tenantId: number, companyId: number, payload: any) {
    const tenant = await Tenant.findByPk(tenantId);

    if (!tenant) {
      throw new NotFoundException('Tenant Not Found');
    }

    const url = await this.getUploadUrl(tenantId, companyId);

    const { sendingType, email, phoneNumber } = payload;

    if (sendingType === 'phoneNumber') {
      return this.twilioService.sendSms(phoneNumber, url);
    } else {
      return this.mailService.sendEmail(
        {
          type: 'uploadUrl',
          data: { fullName: `${tenant.firstName} ${tenant.lastName}` },
        },
        { email, hashOrUrl: url }
      );
    }
  }

  async sendSignUrl(tenantId: number, rentalId: number, payload: any) {
    const tenant = await Tenant.findByPk(tenantId);

    if (!tenant) {
      throw new NotFoundException('Tenant Not Found');
    }

    const { sendingType, email, phoneNumber, signUrl } = payload;

    const reservationData =
      await this.rentalService.getFilteredRentalDataForEmail(rentalId);
    const { x, y, z } = reservationData.storageUnit.unitDimensions;

    if (sendingType === 'phoneNumber') {
      return this.twilioService.sendSms(phoneNumber, signUrl);
    } else {
      const formattedDate =
        reservationData.scheduledMoveInDate &&
        new Date(reservationData.scheduledMoveInDate).toLocaleDateString(
          'en-US',
          {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }
        );
      const pricing = reservationData.packageType.exampleUnit.pricingGroup
        .pricing as any;
      return this.mailService.sendEmail(
        {
          type: 'signUrl',
          data: {
            fullName: `${tenant.firstName} ${tenant.lastName}`,
            unit: reservationData.storageUnit.name,
            package: reservationData.packageType.unitPackage.name,
            dimensions: z ? `${x}x${y}x${z}` : `${x}x${y}`,
            type: reservationData.packageType.name,
            moveInDate: formattedDate,
            totalDueMonthly: pricing[0].price / 100,
            facilityName: reservationData.facility.name,
          },
        },
        { email, hashOrUrl: signUrl }
      );
    }
  }

  async createVerificationForTenantAndSend(tenantId: number, rentalId: number) {
    const tenant = await Tenant.findByPk(tenantId);
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const template: any = await this.documentService.getDefaultTemplateByType(
      DocumentTemplateTypeEnum.agreement
    );

    const { buffer, signatureData } = await generatePdfFromJson(template, {
      email: tenant.email,
      lastName: tenant.lastName,
      firstName: tenant.firstName,
    });

    const resultData = await this.anvilService.uploadPdfToAnvil(
      buffer,
      {
        name: `${tenant.firstName} ${tenant.lastName}`,
        email: tenant.email,
      },
      signatureData,
      rentalId,
      tenantId
    );

    return {
      message: 'sended',
      resultData,
      templateImage: getS3FileUrl(template.templateImage),
    };
  }

  async getTenantFacilityIds(tenantId: number) {
    const tenant = await Tenant.findByPk(tenantId, {
      include: [
        {
          model: TenantFacilities,
          include: [{ model: Facility }],
        },
      ],
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const facilityIds = tenant.tenantFacilities.map((item) => item.facility.id);
    return [...new Set(facilityIds)];
  }

  async verifyOtp({ facilityId, email, otp }: IVerifyOtp) {
    const tenant = await this.getTenantByEnteredEmail(email, facilityId, true);

    if (!tenant) {
      return {
        message: 'Tenant not found',
      };
    }

    if (tenant.otp !== otp) {
      return {
        message: 'Wrong OTP',
      };
    } else {
      await tenant.update({ otp: null });
      return {
        message: 'Success',
      };
    }
  }

  async changeTenantPassword({ facilityId, email, password }: IChangePassword) {
    const tenant = await this.getTenantByEnteredEmail(email, facilityId, true);

    if (!tenant) {
      return {
        message: 'Tenant not found',
      };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    tenant.update({ password: hashedPassword });
  }

  async forgotTenantPassword({ facilityId, email }: IForgot) {
    const tenant = await this.getTenantByEnteredEmail(email, facilityId, true);

    if (!tenant) {
      return {
        message: 'Tenant not found',
      };
    }

    const oneTimePass = Math.floor(Math.random() * 900000) + 100000;

    await tenant.update({ otp: oneTimePass });

    await this.mailService.sendEmail(
      {
        type: 'oneTimePass',
        data: {
          email,
          fullName: `${tenant.firstName} ${tenant.lastName}`,
          oneTimePass,
        },
      },
      { toAdmin: false, email, hashOrUrl: 'One time password' }
    );

    return {
      message: 'Success',
    };
  }

  async login({ facilityId, email, password }: IChangePassword, res: Response) {
    const websites = await Website.findAll({
      include: {
        model: FacilityWebsite,
        where: { facilityId },
      },
    });

    const tenant = await Tenant.findOne({
      where: { email, companyWebsiteId: +websites?.[0].id },
      attributes: { exclude: ['createdAt', 'deletedAt', 'updatedAt'] },
    });

    if (!tenant) {
      return {
        message: 'Tenant not found',
      };
    }

    const isPasswordValid = await bcrypt.compare(password, tenant.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Wrong password');
    }

    const { accessToken, refreshToken } = await this.generateNewToken(
      tenant.id,
      email
    );

    tenant.update({ refreshToken: refreshToken });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'none',
      maxAge: cookieExpTimes.refreshToken,
    });

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'none',
      maxAge: cookieExpTimes.accessToken,
    });

    return res.status(200).json({
      message: 'Login success',
      userId: tenant['id'],
      refreshToken: refreshToken,
      accessToken: accessToken,
    });
  }

  async refreshTokens(
    { facilityId, email }: IForgot,
    refToken: string,
    res: any
  ) {
    const tenant = await this.getTenantByEnteredEmail(email, facilityId, true);

    if (!tenant) {
      return {
        message: 'Tenant not found',
      };
    }

    const { accessToken } = await this.generateNewToken(tenant.id, email);

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'none',
      maxAge: cookieExpTimes.accessToken,
    });

    return res.status(200).json({
      message: 'Access Token updated',
      accessToken,
    });
  }

  async generateNewToken(userId: number, email: string) {
    const accessToken = jwt.sign({ userId, email }, this.accessSecretKey, {
      expiresIn: ExpirationTimes.ACCESS_TOKEN,
    });

    const refreshToken = jwt.sign({ userId, email }, this.refreshSecretKey, {
      expiresIn: ExpirationTimes.REFRESH_TOKEN,
    });

    return { refreshToken, accessToken };
  }
}
