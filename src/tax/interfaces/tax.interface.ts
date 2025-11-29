export interface ICreateTax {
  name: string;
  description?: string;
  feeRate?: number;
  merchandiseRate?: number;
  rentalRate?: number;
  facilityIds: number[];
}

export interface IEditTax {
  name?: string;
  description?: string;
  feeRate?: number;
  merchandiseRate?: number;
  rentalRate?: number;
  facilityIds?: number[];
}
