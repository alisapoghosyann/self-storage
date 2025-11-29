export interface IPricingUpdate {
  facilityIds?: number[];
  name?: string;
  basePrice?: number;
  pricingItems?: IEditPricingElement[];
}

export interface ICreatePricing {
  facilityIds: number[];
  name: string;
  basePrice: number;
  pricingItems: ICreatePricingElement[];
}

export interface ICreatePricingElement {
  price: number;
  currency: string;
  pricingPeriod: string;
  pricingPlatform: string;
}

export interface IEditPricingElement {
  id?: number;
  price?: number;
  currency?: string;
  pricingPeriod?: string;
  pricingPlatform?: string;
}
