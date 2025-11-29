export type TenantType = 'lead' | 'tenant' | 'new_lead';

export interface IBusinessData {
  name: string;
  businessNameId?: number;
}

export interface ITenantPhoneNumber {
  phoneNumber: string;
  isPrimary?: boolean;
  extension?: string;
  SMSCapable: boolean;
  phoneCountryCode: string;
}

export interface ITenantAddress {
  addressId?: number;
  streetAddress: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface IChangeTenant {
  email: string;
  firstName?: string;
  lastName?: string;
  phoneNumbers?: ITenantPhoneNumber[];
  addresses?: ITenantAddress[];
  isBusiness: boolean;
  business?: IBusinessData;
  facilityId: number;
  password?: string;
  passwordConfirm?: string;
}

export interface ITenantContact {
  id?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  note?: string;
  phoneNumbers: ITenantPhoneNumber[];
  addresses?: ITenantAddress[];
  accessCode?: string;
  allowAccess?: boolean;
  rentalId?: number;
}

export interface IChangeTenantContact {
  id?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  note?: string;
  phoneNumbers?: ITenantPhoneNumber[];
  addresses?: ITenantAddress[];
  accessCode?: string;
  allowAccess?: boolean;
  rentalId?: number;
}

export interface AddOrChangeVerificationDto {
  dateOfBirth?: Date;
  verificationType: 'Manual' | 'Automated';
  documents?: Express.Multer.File[];
  documentsToRemove: number[];
  isForNextStep: boolean;
}

export interface IForgot {
  email: string;
  facilityId: number;
}

export interface IVerifyOtp extends IForgot {
  otp: number;
}

export interface IChangePassword extends IForgot {
  password: string;
}
