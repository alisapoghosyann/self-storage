import { InvoiceTransactions } from '@/invoice/entities/invoice-transactions.entity';
import { Invoice, InvoiceTypeEnum } from '@/invoice/entities/invoice.entity';
import { InvoiceService } from '@/invoice/invoice.service';
import {
  PaymentTransaction,
  TransactionStatusEnum,
  TransactionTypeEnum,
} from '@/stripe/entities/transactions.entity';
import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Rental, RentalStatusEnum } from './entities/rental.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { Tenant } from '@/tenant/entities/tenant.entity';
import { Op, Sequelize, WhereOptions } from 'sequelize';
import { GetRentalInvoicesQueryDto } from './dtos/query.dto';
import { CurrencyEnum } from '@/company/entities/global_companies.entity';
import { InvoiceItemRelationEnum } from '@/invoice/entities/invoice-item.entity';
import { ReservationTotalType } from './interfaces/rental.interface';
import { TaxesFacilities } from '@/tax/entities/tax.facilities.entity';
import { Tax } from '@/tax/entities/tax.entity';
import { FeesFacilities } from '@/fee/entities/fee.facilities.entity';
import { Fee } from '@/fee/entities/fee.entity';
import { InsuranceCompany } from '@/insurance/entities/insurance_companies.entity';
import { InsuranceCompanyTiers } from '@/insurance/entities/insurance_company_tiers.entity';
import { RentalInsurance } from '@/insurance/entities/rental_insurance.entity';
import { FacilityMerchandise } from '@/merchandise/entities/facility_merchandises.entity';
import { UnitPackageType } from '@/package/entities/package_type.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { PricingGroup } from '@/pricing/entities/pricing_group.entity';
import { Pricing } from '@/pricing/entities/pricing.entity';
import { RentalMerchandise } from './entities/rental_merchandise.entity';
import { Merchandises } from '@/merchandise/entities/merchandises.entity';
import { GetUnitPriceUntilMonthDto } from './dtos/unit_merchandise.dto';

@Injectable()
export class RentalInvoiceService {
  constructor(
    @Inject(forwardRef(() => InvoiceService))
    private readonly invoiceService: InvoiceService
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
          include: [
            {
              model: Merchandises,
              include: [
                {
                  model: FacilityMerchandise,
                  where: { facilityId: rental.facilityId },
                  attributes: ['facilityId', 'price', 'merchandiseId'],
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
              include: [
                {
                  model: PricingGroup,
                  include: [
                    {
                      model: Pricing,
                      where: {
                        [Op.and]: [
                          Sequelize.where(
                            Sequelize.fn(
                              'LOWER',
                              Sequelize.col('pricing_platform')
                            ),
                            'web'
                          ),
                          Sequelize.where(
                            Sequelize.fn(
                              'LOWER',
                              Sequelize.col('pricing_period')
                            ),
                            'monthly'
                          ),
                        ],
                      },
                    },
                  ],
                },
              ],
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
      include: [
        {
          model: FeesFacilities,
          where: { facilityId: rental.facilityId },
        },
      ],
    });

    const tax = await Tax.findAll({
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
        const price = facilityMerch.price || 0;
        const count = rentalMerch.count || 0;
        const total = price * count;
        merchandises.push({
          id: merch.id,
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
    const moveInDate = reservation.scheduledMoveInDate || new Date();
    const year = moveInDate.getFullYear();
    const month = moveInDate.getMonth();
    const day = moveInDate.getDate();

    const endOfMonth = new Date(year, month + 1, 0);
    const totalDaysInMonth = endOfMonth.getDate();
    const remainingDays = totalDaysInMonth - day + 1;
    console.log(moveInDate, endOfMonth);
    if (reservation.packageType) {
      const pricingGroup = reservation.packageType.exampleUnit.pricingGroup
        .pricing as any;
      const price = pricingGroup[0].price || 0;
      const dailyRate = price / totalDaysInMonth;
      const proratedRent = Math.floor(dailyRate * remainingDays);

      unitPrice = proratedRent;
      totalBeforeTaxes += unitPrice;
    }

    const insuranceFees = [];
    if (rental.insuranceType === 'company') {
      for (const insurance of reservation.rentalInsurance ?? []) {
        const tier = insurance.insuranceCompanyTier;
        if (tier) {
          const total = tier.premiumAmount || 0;
          insuranceFees.push({
            id: tier.insuranceCompany.id,
            name: tier.insuranceCompany.name,
            total: Math.floor(total),
          });
          totalBeforeTaxes += Math.floor(total);
        }
      }
    }

    const fees: any = [];
    let feesTotal = 0;
    if (feeList && feeList.length) {
      feeList.forEach((fee) => {
        const total = fee.amount || 0;
        if (fee.category === 'reservation') {
          fees.push({
            name: fee.name,
            total: Math.floor(total),
          });
          feesTotal += Math.floor(total);
          totalBeforeTaxes += Math.floor(total);
        } else if (fee.category === 'monthly') {
          fees.push({
            id: fee.id,
            name: fee.name,
            total: Math.floor((total / totalDaysInMonth) * remainingDays),
          });
          feesTotal += Math.floor((total / totalDaysInMonth) * remainingDays);
          totalBeforeTaxes += Math.floor(
            (total / totalDaysInMonth) * remainingDays
          );
        }
      });
    }

    let taxes: any = 0;
    if (tax.length) {
      tax.forEach((item) => {
        const feeRate =
          Math.floor((feesTotal * (item.feeRate || 0)) / 10000) || 0;
        const merchandiseRate =
          Math.floor(
            (merchandisesTotal * (item.merchandiseRate || 0)) / 10000
          ) || 0;
        const rentalRate =
          Math.floor((unitPrice * (item.rentalRate || 0)) / 10000) || 0;
        taxes += Math.floor(feeRate + merchandiseRate + rentalRate);
      });
    }

    const total = Math.floor(totalBeforeTaxes + taxes);
    const moveIn = new Date(rental.scheduledMoveInDate as Date);
    const result = {
      unit: {
        name: rental.storageUnit?.name || null,
        moveInDate: moveIn,
        moveOutDate: new Date(moveIn.getFullYear(), moveIn.getMonth() + 1, 0),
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

  async getUnitPriceUntilMonth({
    rentalId,
    packageTypeId,
    moveInDate,
  }: GetUnitPriceUntilMonthDto) {
    const rental = await Rental.findByPk(rentalId);

    if (!rental) throw new NotFoundException('Rental Not Found');

    const packageType = await UnitPackageType.findOne({
      where: { id: packageTypeId },
      include: [
        {
          model: StorageUnit,
          required: true,
          include: [
            {
              model: PricingGroup,
              required: true,
              include: [
                {
                  model: Pricing,
                  required: true,
                  where: {
                    [Op.and]: [
                      Sequelize.where(
                        Sequelize.fn(
                          'LOWER',
                          Sequelize.col('pricing_platform')
                        ),
                        'web'
                      ),
                      Sequelize.where(
                        Sequelize.fn('LOWER', Sequelize.col('pricing_period')),
                        'monthly'
                      ),
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    });

    if (!packageType) throw new NotFoundException('Package Not Found');

    const pricingGroup = packageType.exampleUnit.pricingGroup.pricing as any;
    const rentRate = +pricingGroup[0].price || 0;

    const fees = await Fee.findAll({
      include: [
        {
          model: FeesFacilities,
          where: { facilityId: rental.facilityId },
          attributes: [],
        },
      ],
    });

    let reservationFeesSum = 0;
    let monthlyFeesSum = 0;
    fees.forEach((fee) => {
      const formatted = fee.amount;
      if (fee.category === 'monthly') {
        monthlyFeesSum += formatted ?? 0;
      } else if (fee.category === 'reservation') {
        reservationFeesSum += formatted ?? 0;
      }
    });

    const year = moveInDate.getFullYear();
    const month = moveInDate.getMonth();
    const day = moveInDate.getDate();

    const endOfMonth = new Date(year, month + 1, 0);
    const totalDaysInMonth = endOfMonth.getDate();
    const remainingDays = totalDaysInMonth - day + 1;

    const dailyRate = rentRate / totalDaysInMonth;
    const proratedRent = Math.floor(dailyRate * remainingDays);
    const monthlyFeesForFirstMonth = Math.floor(
      (monthlyFeesSum / totalDaysInMonth) * remainingDays
    );
    const reservationFeesSumForFirstMonth = Math.floor(reservationFeesSum);
    const totalDueAtMoveIn = Math.floor(
      proratedRent + reservationFeesSumForFirstMonth + monthlyFeesForFirstMonth
    );
    console.log(dailyRate, remainingDays);

    return {
      proratedRent,
      monthlyFeesForFirstMonth,
      reservationFeesSumForFirstMonth,
      totalDueAtMoveIn,
      rentRate,
      monthlyFeesSum,
      totalDueMonthly: Math.floor(rentRate + monthlyFeesSum),
    };
  }

  async createInvoiceForRental(
    rentalId: number,
    { unit, merchandise, fees, insurance, taxes }: ReservationTotalType
  ) {
    const rentalData = await Rental.findByPk(rentalId, {
      include: [{ model: Tenant }, { model: Invoice }],
    });

    if (!rentalData) {
      throw new NotFoundException('Rental not Found');
    }

    const invoiceItems = [];

    if (unit) {
      invoiceItems.push({
        relatedTo: InvoiceItemRelationEnum.rental,
        invoiceItemAmount: unit.total,
      });
    }

    if (merchandise) {
      invoiceItems.push({
        relatedTo: InvoiceItemRelationEnum.merchandises,
        invoiceItemAmount: merchandise.reduce(
          (acc, item) => (acc += item.total),
          0
        ),
      });
    }

    if (fees) {
      invoiceItems.push({
        relatedTo: InvoiceItemRelationEnum.fees,
        invoiceItemAmount: fees.reduce((acc, item) => (acc += item.total), 0),
      });
    }

    if (insurance) {
      invoiceItems.push({
        relatedTo: InvoiceItemRelationEnum.insurance,
        invoiceItemAmount: insurance.reduce(
          (acc, item) => (acc += item.total),
          0
        ),
      });
    }

    if (taxes) {
      invoiceItems.push({
        relatedTo: InvoiceItemRelationEnum.taxes,
        invoiceItemAmount: taxes,
      });
    }
    const now = new Date();
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const dueDate = rentalData.invoices.length
      ? rentalData.scheduledMoveInDate
      : lastDayOfMonth;

    const res = await this.invoiceService.createInvoice(
      {
        type: InvoiceTypeEnum.monthly,
        currency: CurrencyEnum.EURO,
        tenantId: rentalData.tenantId,
        invoiceItems: invoiceItems,
        rentalId,
      },
      dueDate || lastDayOfMonth
    );

    return res;
  }

  async getRentalInvoices({
    search,
    page = 1,
    pageSize = 10,
    startDate,
    endDate,
    facilityIds,
    onlyDues = true,
    statuses,
    allPages,
    forCsv,
  }: GetRentalInvoicesQueryDto) {
    const facilityWhere: WhereOptions<Facility> = {
      ...(facilityIds && { id: { [Op.in]: facilityIds } }),
    };

    const invoiceWhere: WhereOptions<Invoice> = {
      ...(startDate || endDate
        ? {
            dueDate: {
              ...(startDate && { gte: startDate }),
              ...(endDate && { lte: endDate }),
            },
          }
        : {}),
      ...(onlyDues && {
        [Op.not]: [
          {
            totalPaid: { [Op.eq]: Sequelize.col('total_amount') },
          },
        ],
      }),
      ...(statuses && { status: { [Op.in]: statuses } }),
    };

    const rentalWhere: WhereOptions<Rental> = {
      ...(search && !Number.isNaN(Number(search))
        ? {
            id: Number(search),
          }
        : {}),
    };

    const tenantWhere: WhereOptions<Tenant> = {
      ...(search
        ? {
            [Op.or]: [
              {
                firstName: { [Op.iLike]: `${search}` },
              },
              {
                lastName: { [Op.iLike]: `${search}` },
              },
              {
                email: { [Op.iLike]: `${search}` },
              },
            ],
          }
        : {}),
    };

    const offset = (page - 1) * pageSize;

    const findAllQuery: any = {
      where: rentalWhere,

      order: [['createdAt', 'DESC']],
      include: [
        {
          model: Invoice,
          required: true,
          where: invoiceWhere,
          include: [
            {
              model: InvoiceTransactions,
              required: true,
              include: [
                {
                  model: PaymentTransaction,
                  where: {
                    status: TransactionStatusEnum.succeeded,
                  },
                  required: false,
                },
              ],
            },
          ],
        },
        {
          model: Tenant,
          where: tenantWhere,
          attributes: ['email', 'id', 'firstName', 'lastName'],
        },
        { model: Facility, where: facilityWhere },
      ],
    };

    if (!allPages) {
      findAllQuery.limit = pageSize;
      findAllQuery.offset = offset;
    }

    const rentals = await Rental.findAll(findAllQuery);

    const rentalCount = await Rental.count({
      where: rentalWhere,
      distinct: true,
      col: 'id',
      include: [
        {
          model: Invoice,
          required: true,
          where: invoiceWhere,
          include: [
            {
              model: InvoiceTransactions,
              required: true,
              include: [
                {
                  model: PaymentTransaction,
                  where: {
                    status: TransactionStatusEnum.succeeded,
                  },
                  required: false,
                },
              ],
            },
          ],
        },
        {
          model: Tenant,
          where: tenantWhere,
          required: true,
        },
        {
          model: Facility,
          where: facilityWhere,
          required: true,
        },
      ],
    });

    const result = rentals.map((rental) => {
      const invoices = rental.invoices || [];

      const allTransactions = invoices.flatMap(
        (invoice) =>
          invoice.transactions.flatMap((invTrx) =>
            invTrx.transaction?.status === TransactionStatusEnum.succeeded
              ? [invTrx.transaction]
              : []
          ) ?? []
      );

      const lastPaymentDate = allTransactions.length
        ? allTransactions.sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
          )[0].createdAt
        : null;

      const amountDue = invoices.reduce(
        (sum, inv) => sum + (inv.totalAmount - inv.totalPaid),
        0
      );
      const latestDueDate = invoices.length
        ? invoices
            .filter((i) => i.dueDate)
            .sort((a, b) => b.dueDate.getTime() - a.dueDate.getTime())[0]
            .dueDate
        : null;

      return {
        rentalId: rental.id,
        tenantId: rental.tenantId,
        lastPaymentDate,
        amountDue,
        dueDate: latestDueDate,
        tenant: rental.tenant,
        facilityId: { name: rental.facility.name, id: rental.facilityId },
        invoiceIds: rental.invoices.map((invoice) => invoice.id),
      };
    });

    return {
      data: forCsv ? result.map(this.flattenRentalInvoice) : result,
      total: rentalCount,
      currentPage: page,
      totalPages: Math.ceil(rentalCount / pageSize),
    };
  }

  //optimize later
  async getCurrentMonthInvoice(rentalId: number) {
    const now = new Date();
    const targetMonth = now.getMonth();
    const targetYear = now.getFullYear();
    const startOfTargetMonth = new Date(targetYear, targetMonth, 1, 0, 0, 0, 0);
    const endOfTargetMonth = new Date(
      targetYear,
      targetMonth + 1,
      0,
      23,
      59,
      59,
      999
    );
    const existingInvoice = await Invoice.findOne({
      where: {
        rentalId,
        createdAt: {
          [Op.gte]: startOfTargetMonth,
          [Op.lte]: endOfTargetMonth,
        },
      },
      include: [
        {
          model: InvoiceTransactions,
          required: true,
          include: [
            {
              model: PaymentTransaction,
              required: true,
              where: {
                status: TransactionStatusEnum.succeeded,
                type: { [Op.ne]: TransactionTypeEnum.REFUND_ISSUED },
              },
            },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 1,
    });

    if (!existingInvoice) {
      throw new NotFoundException('Invoice not found');
    }

    return {
      id: existingInvoice.id as number,
      totalAmount: existingInvoice.totalAmount,
      paidTransactions: existingInvoice.transactions.map((itx) => ({
        transactionId: itx.transaction.id as number,
        amount: itx.transaction.amount,
        status: itx.transaction.status,
        referenceNumber: itx.transaction.referenceNumber,
        type: itx.transaction.type,
        paymentMethodId: itx.transaction.paymentMethodId,
        currency: itx.transaction.currency,
      })),
    };
  }

  async getExistingInvoiceOrCreate(rentalId: number, forNextMonth?: boolean) {
    const now = new Date();

    const targetMonth = forNextMonth ? now.getMonth() + 1 : now.getMonth();
    const targetYear =
      forNextMonth && targetMonth === 12
        ? now.getFullYear() + 1
        : now.getFullYear();

    const startOfTargetMonth = new Date(
      targetYear,
      targetMonth % 12,
      1,
      0,
      0,
      0,
      0
    );

    const endOfTargetMonth = new Date(
      targetYear,
      (targetMonth + 1) % 12,
      0,
      23,
      59,
      59,
      999
    );

    const existingInvoice = await Invoice.findOne({
      where: {
        rentalId,
        createdAt: {
          [Op.gte]: startOfTargetMonth,
          [Op.lte]: endOfTargetMonth,
        },
      },
      order: [['createdAt', 'ASC']],
    });

    if (!existingInvoice) {
      const resTotal = await this.getReservationTotal(rentalId);

      await Rental.update({ status: 'reserved' }, { where: { id: rentalId } });
      return this.createInvoiceForRental(rentalId, resTotal);
    }

    return existingInvoice;
  }

  async addInvoicesToActiveRentals() {
    const now = new Date();

    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
      0,
      0,
      0,
      0
    );
    const endOfMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999
    );

    const rentals = await Rental.findAll({
      where: {
        status: {
          [Op.in]: [RentalStatusEnum.reserved, RentalStatusEnum.movedIn],
        },
        scheduledMoveInDate: {
          [Op.lt]: now,
        },
        scheduledMoveOutDate: {
          [Op.notBetween]: [startOfMonth, endOfMonth],
        },
      },
    });

    await Promise.all(
      rentals.map(async (rental) => {
        await this.getExistingInvoiceOrCreate(rental.id, true);
      })
    );
  }

  flattenRentalInvoice(rental: any): Record<string, any> {
    const tenant = rental.tenant ?? {};
    const facility = rental.facilityId ?? {};
    const dueDate = rental.dueDate ?? null;
    const lastPaymentDate = rental.lastPaymentDate ?? null;

    const status =
      dueDate &&
      new Date(dueDate).getTime() < new Date().setHours(23, 59, 59, 999)
        ? 'Overdue'
        : 'Upcoming';

    const formattedAmountDue = rental.amountDue
      ? `${(rental.amountDue / 100).toFixed(2)}`
      : '0.00';

    return {
      rentalId: rental.rentalId,
      dueDate,
      amountDue: formattedAmountDue,
      lastPaymentDate,

      facility: facility.name ?? '',
      accountFrom: `${tenant.firstName ?? ''} ${tenant.lastName ?? ''}`.trim(),

      firstname: tenant.firstName ?? '',
      lastname: tenant.lastName ?? '',
      email: tenant.email ?? '',

      accountTo: 'CubeWiser',

      outstandingInvoices: rental.invoiceIds?.join(', ') ?? '',
    };
  }
}
