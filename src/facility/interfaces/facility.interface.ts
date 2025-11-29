export interface ICreateFacilityData {
  name: string;
  address: {
    streetAddress: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  phoneNumbers: {
    phoneNumber: string;
    phoneCountryCode: string;
  }[];
  hours: IWorkingHours[];
  social: {
    name: string;
    url: string;
  }[];
}

export interface IUpdateFacility {
  name?: string;
  address?: {
    streetAddress?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  phoneNumbers?: {
    phoneNumber: string;
    phoneCountryCode: string;
  }[];
  hours?: IWorkingHours[];
  social?: {
    name: string;
    url: string;
  }[];
}

export interface IWorkingHours {
  weekday: string;
  from: string;
  to: string;
}

export interface IFacilityGetNamesOptions {
  portalUserId?: number;
  companyUserId?: number;
  forPermission?: string;
  withId?: boolean;
  email?: string;
}
