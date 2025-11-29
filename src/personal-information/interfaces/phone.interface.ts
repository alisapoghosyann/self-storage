export interface IPhoneNumber {
  phoneCountryCode: string;
  phoneNumber: string;
  extension?: string;
  SMSCapable?: boolean;
  isPrimary?: boolean;
}
