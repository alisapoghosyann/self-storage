import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Rental, RentalStatusEnum } from './entities/rental.entity';
import { UnitPackageType } from '@/package/entities/package_type.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { RentalMerchandise } from './entities/rental_merchandise.entity';
import { RentalInsurance } from '@/insurance/entities/rental_insurance.entity';
import { Merchandises } from '@/merchandise/entities/merchandises.entity';
import { InsuranceCompanyTiers } from '@/insurance/entities/insurance_company_tiers.entity';
import { InsuranceCompany } from '@/insurance/entities/insurance_companies.entity';
import { Fee } from '@/fee/entities/fee.entity';
import { FeesFacilities } from '@/fee/entities/fee.facilities.entity';
import { Tax } from '@/tax/entities/tax.entity';
import { TaxesFacilities } from '@/tax/entities/tax.facilities.entity';
import { FacilityMerchandise } from '@/merchandise/entities/facility_merchandises.entity';
import { PricingGroup } from '@/pricing/entities/pricing_group.entity';
import { Pricing } from '@/pricing/entities/pricing.entity';
import { CancelRentalActionDto } from './dtos/rental_actions.dto';
import {
  InvoiceItem,
  InvoiceItemRelationEnum,
} from '@/invoice/entities/invoice-item.entity';
import { StripeService } from '@/stripe/stripe.service';
import { TransactionService } from '@/stripe/transaction.service';
import { InvoiceService } from '@/invoice/invoice.service';
import { RentalInvoiceService } from './rental_invoice.service';
import { Tenant } from '@/tenant/entities/tenant.entity';
import { Transaction } from 'sequelize';
import {
  PaymentTransaction,
  TransactionStatusEnum,
  TransactionTypeEnum,
} from '@/stripe/entities/transactions.entity';

@Injectable()
export class RentalActionsService {
  constructor(
    private readonly stripeService: StripeService,
    private readonly transactionService: TransactionService,
    private readonly rentalInvoiceService: RentalInvoiceService
  ) {}

  async getReservationTotal(rentalId: number) {
    const rental = await Rental.findOne({
      where: { id: rentalId },
      attributes: [
        'id',
        'facilityId',
        'packageTypeId',
        'insuranceType',
        'scheduledMoveInDate',
        'scheduledMoveOutDate',
      ],
      include: [
        {
          model: StorageUnit,
          attributes: ['name'],
        },
      ],
    });

    if (!rental) throw new NotFoundException('Reservation not found');

    const reservation = await Rental.findOne({
      where: { id: rentalId },
      attributes: [
        'id',
        'facilityId',
        'packageTypeId',
        'insuranceType',
        'scheduledMoveInDate',
        'scheduledMoveOutDate',
      ],
      include: [
        {
          model: RentalMerchandise,
          attributes: ['count'],
          include: [
            {
              model: Merchandises,
              attributes: ['name'],
              include: [
                {
                  model: FacilityMerchandise,
                  where: { facilityId: rental.facilityId },
                  attributes: ['price', 'merchandiseId'],
                },
              ],
            },
          ],
        },
        {
          model: UnitPackageType,
          include: [
            {
              model: StorageUnit,
              include: [{ model: PricingGroup, include: [{ model: Pricing }] }],
            },
          ],
        },
        {
          model: RentalInsurance,
          include: [
            {
              model: InsuranceCompanyTiers,
              attributes: ['premiumAmount', 'insuranceCompanyId'],
              include: [
                {
                  model: InsuranceCompany,
                  attributes: ['id', 'name'],
                },
              ],
            },
          ],
        },
      ],
    });
    if (!reservation) throw new NotFoundException('Reservation not found');

    const feeList = await Fee.findAll({
      attributes: ['name', 'amount'],
      include: [
        {
          model: FeesFacilities,
          where: { facilityId: rental.facilityId },
          attributes: [],
        },
      ],
    });

    const tax = await Tax.findOne({
      attributes: ['name', 'feeRate', 'merchandiseRate', 'rentalRate'],
      include: [
        {
          model: TaxesFacilities,
          where: { facilityId: rental.facilityId },
          attributes: [],
        },
      ],
    });

    let totalBeforeTaxes = 0;
    const merchandises = [];
    let merchandisesTotal = 0;
    for (const rentalMerch of reservation.rentalMerchandise ?? []) {
      const merch = rentalMerch.merchandise;
      const facilityMerch = merch?.facilityMerchandises?.[0];

      if (merch && facilityMerch) {
        const price = this.formatPrice(facilityMerch.price) || 0;
        const count = rentalMerch.count || 0;
        const total = price * count;
        merchandises.push({
          name: merch.name,
          price,
          count,
          total,
        });
        merchandisesTotal += total;
        totalBeforeTaxes += total;
      }
    }

    let unitPrice = 0;
    if (reservation.packageType) {
      const pricingGroup = reservation.packageType.exampleUnit.pricingGroup
        .pricing as any;
      const price = this.formatPrice(pricingGroup[0].price) || 0;
      const moveInDate = reservation.scheduledMoveInDate || new Date();
      const year = moveInDate.getFullYear();
      const month = moveInDate.getMonth();
      const day = moveInDate.getDate();

      const endOfMonth = new Date(year, month + 1, 0);
      const totalDaysInMonth = endOfMonth.getDate();
      const remainingDays = totalDaysInMonth - day + 1;
      const dailyRate = price / totalDaysInMonth;
      const proratedRent = +(dailyRate * remainingDays).toFixed(2);

      unitPrice = proratedRent;
      totalBeforeTaxes += unitPrice;
    }

    const insuranceFees = [];
    if (rental.insuranceType === 'company') {
      for (const insurance of reservation.rentalInsurance ?? []) {
        const tier = insurance.insuranceCompanyTier;
        if (tier) {
          const total = this.formatPrice(tier.premiumAmount) || 0;
          insuranceFees.push({
            name: tier.insuranceCompany.name,
            total,
          });
          totalBeforeTaxes += total;
        }
      }
    }

    const fees: any = [];
    let feesTotal = 0;
    if (feeList && feeList.length) {
      feeList.forEach((fee) => {
        const total = this.formatPrice(fee.amount) || 0;
        fees.push({
          name: fee.name,
          total,
        });
        feesTotal += total;
        totalBeforeTaxes += total;
      });
    }

    let taxes: any = 0;
    if (tax) {
      const feeRate = (feesTotal * tax.feeRate) / 10000 || 0;
      const merchandiseRate =
        (merchandisesTotal * tax.merchandiseRate) / 10000 || 0;
      const rentalRate = (unitPrice * tax.rentalRate) / 10000 || 0;
      taxes = feeRate + merchandiseRate + rentalRate;
    }

    const total = totalBeforeTaxes + taxes;

    const result = {
      unit: {
        name: rental.storageUnit?.name || null,
        moveInDate: rental.scheduledMoveInDate,
        moveOutDate: new Date(
          new Date().getFullYear(),
          new Date().getMonth() + 1,
          0
        ),
        total: unitPrice,
      },
      merchandise: merchandises,
      insurance: insuranceFees,
      fees,
      taxes,
      totalBeforeTaxes,
      total,
    };

    return result;
  }

  formatPrice(cents: number | null | undefined) {
    if (cents == null) return null;
    return +(cents / 100).toFixed(2);
  }

  async changeRentalStatus(rentalId: number, status: RentalStatusEnum) {
    const rental = await Rental.findByPk(rentalId);
    if (!rental) throw new NotFoundException('Rental Not Found');
    await rental.update({ status: status });
  }

  async cancelReservation(rentalId: number, payload: CancelRentalActionDto) {
    const rentalData = await Rental.findByPk(rentalId, {
      include: {
        model: Tenant,
      },
    });

    if (!rentalData) {
      throw new NotFoundException('Rental not found');
    }

    if (
      !(
        rentalData.status === RentalStatusEnum.reserved ||
        rentalData.status === RentalStatusEnum.draft
      )
    ) {
      throw new BadRequestException(
        'Cannot cancel reservation due to invalid status.'
      );
    }

    const activeInvoice =
      await this.rentalInvoiceService.getCurrentMonthInvoice(rentalId);

    if (!activeInvoice.paidTransactions.length) {
      throw new BadRequestException(
        'The current invoice has no successful payment transactions.'
      );
    }

    if (rentalData.status === RentalStatusEnum.reserved) {
      let totalRefundAmount = 0;
      const breakdown: Record<string, number> = {};

      for (const key of Object.values(InvoiceItemRelationEnum)) {
        const value = payload[key];

        if (!value) continue;

        if (Array.isArray(value)) {
          let subTotal = 0;
          for (const { amount } of value) {
            subTotal += amount;
          }
          totalRefundAmount += subTotal;
          breakdown[key] = subTotal;
        } else {
          totalRefundAmount += value;
          breakdown[key] = value;
        }
      }

      if (totalRefundAmount) {
        activeInvoice.paidTransactions.map(
          async ({
            transactionId,
            referenceNumber,
            amount,
            currency,
            paymentMethodId,
          }) => {
            if (totalRefundAmount) {
              if (amount < totalRefundAmount) {
                await this.stripeService.refundPayment({
                  paymentIntentId: referenceNumber,
                  amount: amount,
                  reason: 'requested_by_customer',
                  tenantId: rentalData.tenantId,
                });

                await PaymentTransaction.create({
                  paymentTransactionId: transactionId,
                  type: TransactionTypeEnum.REFUND_ISSUED,
                  status: TransactionStatusEnum.succeeded,
                  amount: amount,
                  tenantId: rentalData.tenantId,
                  faciltiyId: rentalData.facilityId,
                  paymentMethodId,
                  currency,
                });

                totalRefundAmount -= amount;
              } else {
                await this.stripeService.refundPayment({
                  paymentIntentId: referenceNumber,
                  amount: totalRefundAmount,
                  reason: 'requested_by_customer',
                  tenantId: rentalData.tenantId,
                });

                await PaymentTransaction.create({
                  paymentTransactionId: transactionId,
                  type: TransactionTypeEnum.REFUND_ISSUED,
                  status: TransactionStatusEnum.succeeded,
                  amount: totalRefundAmount,
                  tenantId: rentalData.tenantId,
                  faciltiyId: rentalData.facilityId,
                  paymentMethodId,
                  currency,
                });

                totalRefundAmount = 0;
              }
            }
          }
        );
      }

      if (totalRefundAmount === 0 && Object.keys(breakdown).length > 0) {
        const invoiceItems = await InvoiceItem.findAll({
          where: { invoiceId: activeInvoice.id },
        });

        for (const [relatedTo, refundAmount] of Object.entries(breakdown)) {
          const item = invoiceItems.find(
            (i) => i.relatedTo === relatedTo && i.invoiceItemPaid
          );

          if (item) {
            item.invoiceItemPaid = Math.max(
              item.invoiceItemPaid - refundAmount,
              0
            );
            await item.save();
          }
        }
      }
    }

    await this.changeRentalStatus(rentalId, RentalStatusEnum.canceled);
  }

  async changeMoveInDate(rentalId: number, newDate: Date) {
    const rental = await Rental.findByPk(rentalId, {
      include: {
        model: Tenant,
      },
    });
    if (!rental) throw new NotFoundException('Rental Not Found');

    if (rental.status !== RentalStatusEnum.reserved) {
      throw new BadRequestException(
        'Cannot change moveInDate reservation due to invalid status.'
      );
    }

    await rental.update({ scheduledMoveInDate: newDate });
  }

  async changeMoveOutDate(rentalId: number, newDate: Date) {
    const rental = await Rental.findByPk(rentalId);
    if (!rental) throw new NotFoundException('Rental Not Found');
    await rental.update({ scheduledMoveInDate: newDate });
  }

  async changeUnitSelection(
    rentalId: number,
    {
      storageUnitId,
      packageTypeId,
    }: { storageUnitId: number; packageTypeId: number }
  ) {
    const rental = await Rental.findByPk(rentalId);
    if (!rental) throw new NotFoundException('Rental Not Found');
    await rental.update({ storageUnitId, packageTypeId });
  }
}
