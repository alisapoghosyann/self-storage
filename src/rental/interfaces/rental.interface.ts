export interface IMerchandise {
  merchandiseId: number;
  count: number;
}

export interface IStoredVehicles {
  id?: number;
  make?: string;
  model?: string;
  vin?: string;
  licensePlateNumber?: string;
  licenseState?: string;
  description?: string;
}

export interface IGetAllRentalsQuery {
  page?: number;
  pageSize?: number;
  facilityIds?: number[];
}

export interface ReservationTotalType {
  unit: {
    name: string | null;
    moveInDate: Date | undefined;
    moveOutDate: Date | undefined;
    total: number;
  };
  merchandise: { name: string; total: number; price: number; count: number }[];
  insurance: { name: string; total: number }[];
  fees: { name: string; total: number }[];
  taxes: number;
  totalBeforeTaxes: any;
  total: any;
}
