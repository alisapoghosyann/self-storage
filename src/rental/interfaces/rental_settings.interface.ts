import { BillingCycleEnum } from '../dtos/rental_settings.dto';

export interface IEditRentalSettings {
  lastFeeId?: number;
  invoiceTiming?: number;
  lateFeeTiming?: number;
  facilityIds?: number[];
  feeIds?: number[];
  billing_cycle?: BillingCycleEnum;
}

export interface ICreateRentalSettings {
  lastFeeId: number;
  invoiceTiming: number;
  lateFeeTiming: number;
  facilityIds: number[];
  feeIds: number[];
  billing_cycle: BillingCycleEnum;
}
