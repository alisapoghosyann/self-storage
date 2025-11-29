import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Op, WhereOptions } from 'sequelize';
import { Facility } from '@/facility/entities/facilities.entity';
import { Invoice } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { Rental } from '@/rental/entities/rental.entity';
import { InvoiceTransactions } from './entities/invoice-transactions.entity';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';
import { PersonalInformationService } from '@/personal-information/personal-information.service';
import { RentalMerchandise } from '@/rental/entities/rental_merchandise.entity';
import { Merchandises } from '@/merchandise/entities/merchandises.entity';
import { RentalInsurance } from '@/insurance/entities/rental_insurance.entity';
import { InsuranceCompany } from '@/insurance/entities/insurance_companies.entity';
import { InsuranceCompanyTiers } from '@/insurance/entities/insurance_company_tiers.entity';
import { UnitPackageType } from '@/package/entities/package_type.entity';
import { Tenant } from '@/tenant/entities/tenant.entity';
import { FacilityMerchandise } from '@/merchandise/entities/facility_merchandises.entity';
import { Sequelize } from 'sequelize-typescript';
import { MailService } from '@/mail/mail.service';
import {
  PaymentTransaction,
  TransactionStatusEnum,
} from '@/stripe/entities/transactions.entity';
import {
  PersonalInfoModelTypeEnum,
  PersonalInfoTypeEnum,
} from '@/personal-information/interfaces/company-info.interface';
import { RentalInvoiceService } from '@/rental/rental_invoice.service';
import { CreateInvoiceDto, GetAllInvoicesDto } from './invoice.dto';

@Injectable()
export class InvoiceService {
  constructor(
    private readonly personalInformationService: PersonalInformationService,
    private readonly mailService: MailService,
    @Inject(forwardRef(() => RentalInvoiceService))
    private readonly rentalInvoiceService: RentalInvoiceService
  ) {}

  async createInvoice(
    { type, invoiceItems, currency, tenantId, rentalId }: CreateInvoiceDto,
    dueDate: Date
  ) {
    const referenceNumber = `INV-${uuidv4().slice(0, 8).toUpperCase()}`;
    const totalAmount = invoiceItems.reduce(
      (sum, item) => sum + +item.invoiceItemAmount,
      0
    );

    const invoice = await Invoice.create({
      referenceNumber,
      type,
      currency,
      totalAmount,
      totalPaid: 0,
      tenantId,
      rentalId: rentalId || null,
      dueDate,
    });

    for (const item of invoiceItems) {
      await InvoiceItem.create({
        ...item,
        invoiceItemAmount: +item.invoiceItemAmount,
        invoiceId: invoice.id,
      });
    }

    return invoice;
  }

  async getInvoiceById(invoiceId: number) {
    const invoice = await Invoice.findByPk(invoiceId, {
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      include: [
        {
          model: InvoiceItem,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
      ],
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }

  async getInvoiceByTenantId(tenantId: number) {
    const invoice = await Invoice.findAll({
      where: { tenantId },
      attributes: [
        [
          Sequelize.literal(
            'TO_CHAR("total_paid"::numeric / 100, \'FM999999999.00\')'
          ),
          'totalPaid',
        ],
      ],
      include: [
        {
          model: InvoiceItem,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
      ],
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }

  async getAllInvoices({
    facilityIds = [],
    page = 1,
    pageSize = 10,
    onlyDues = true,
    statuses,
    allPages = false,
    forCsv = false,
    startDate,
    endDate,
  }: GetAllInvoicesDto) {
    const facilityWhereCondition: WhereOptions<Facility> = {};
    const invoiceWhere: WhereOptions<Invoice> = {
      ...(onlyDues && {
        [Op.not]: [
          {
            totalPaid: { [Op.eq]: Sequelize.col('total_amount') },
          },
        ],
      }),
      ...(statuses && { status: { [Op.in]: statuses } }),
      ...(startDate && { createdAt: { [Op.gte]: startDate } }),
      ...(endDate && { createdAt: { [Op.lte]: endDate } }),
    };

    if (facilityIds && facilityIds.length) {
      facilityWhereCondition.id = { [Op.in]: facilityIds };
    }

    const offset = (page - 1) * pageSize;

    const findAllQuery: any = {
      where: invoiceWhere,
      order: [['createdAt', 'DESC']],
      attributes: [
        'id',
        'type',
        'currency',
        'dueDate',
        'createdAt',
        'referenceNumber',
        'pdfUrl',
        'totalAmount',
        'totalPaid',
      ],
      include: [
        {
          model: InvoiceItem,
          as: 'invoiceItems',
          attributes: [
            'invoiceItemAmount',
            'invoiceItemPaid',
            'relatedTo',
            'description',
            'id',
          ],
        },
        {
          model: InvoiceTransactions,
          attributes: ['id', 'createdAt'],
          include: [
            {
              model: PaymentTransaction,
              attributes: [
                'id',
                'createdAt',
                'type',
                'status',
                'amount',
                'referenceNumber',
                'currency',
              ],
            },
          ],
        },
        {
          model: Rental,
          attributes: ['id'],
          include: [
            {
              model: Facility,
              attributes: ['name', 'id'],
            },
          ],
        },
        {
          model: Tenant,
          attributes: ['firstName', 'lastName', 'email'],
        },
      ],
    };

    if (!allPages) {
      findAllQuery.offset = offset;
      findAllQuery.limit = pageSize;
    }

    const count = await Invoice.count({
      distinct: true,
      where: invoiceWhere,
      include: [
        {
          model: InvoiceItem,
        },
        {
          model: Tenant,
        },
        {
          model: Rental,
          include: [
            {
              model: Facility,
              where: facilityWhereCondition,
            },
          ],
        },
        {
          model: InvoiceTransactions,
          include: [
            {
              model: PaymentTransaction,
            },
            {
              model: InvoiceItem,
            },
          ],
        },
      ],
    });

    const rows = await Invoice.findAll(findAllQuery);

    const filtered = rows.map((row) => {
      const allTransactions =
        row?.transactions.flatMap((invTrx) =>
          invTrx.transaction?.status === TransactionStatusEnum.succeeded
            ? [invTrx.transaction]
            : []
        ) ?? [];

      const lastPaymentDate = allTransactions.length
        ? allTransactions.sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
          )[0].createdAt
        : null;

      return {
        ...row.dataValues,
        lastPaymentDate,
      };
    });

    return {
      data: forCsv ? filtered.map(this.flattenInvoice) : filtered,
      total: count,
      currentPage: page,
      totalPages: Math.ceil(count / pageSize),
    };
  }

  async deleteInvoice(id: number) {
    const invoice = await Invoice.findByPk(id);

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    await invoice.destroy().catch((error) => {
      throw new ConflictException(
        `Failed to delete merchandise: ${error.message}`
      );
    });
  }

  async createFailedTransactionForInvoice(
    invoiceId: number,
    transactionId: number
  ) {
    const invoice = await Invoice.findByPk(invoiceId);
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    await InvoiceTransactions.create({
      where: {
        invoiceId,
        transactionId,
      },
    });
  }

  async applyInvoicePayment(
    invoiceId: number,
    paymentAmount: number,
    transactionId: number
  ) {
    const invoice = await Invoice.findByPk(invoiceId, {
      include: [InvoiceItem],
    });

    if (!invoice) {
      throw new Error('Invoice not found');
    }

    if (paymentAmount <= 0) {
      throw new Error('Payment amount must be greater than zero');
    }

    let remaining = paymentAmount;

    const sortedItems = invoice.invoiceItems.sort((a, b) => {
      const remainingA = a.invoiceItemAmount - a.invoiceItemPaid;
      const remainingB = b.invoiceItemAmount - b.invoiceItemPaid;
      return remainingA - remainingB;
    });

    for (const item of sortedItems) {
      if (remaining <= 0) break;

      const itemRemaining = item.invoiceItemAmount - item.invoiceItemPaid;

      if (itemRemaining > 0) {
        const pay = Math.min(itemRemaining, remaining);
        item.invoiceItemPaid += pay;
        remaining -= pay;
        await item.save();

        await InvoiceTransactions.create({
          invoiceItemId: item.id,
          transactionId: transactionId,
          invoiceId: invoice.id,
        });
      }
    }

    invoice.totalPaid += paymentAmount - remaining;
    await invoice.save();

    const updatedInvoice = await Invoice.findByPk(invoiceId, {
      include: [InvoiceItem],
    });

    return updatedInvoice!;
  }

  async getInvoicePdfData(invoiceId: number, facilityId: number) {
    const invoice = await this.getInvoiceById(invoiceId);
    if (!invoice) throw new NotFoundException('Invoice not found');

    const rental = await this.getRentalDetails(invoice);
    if (!rental) throw new NotFoundException('Associated rental not found');

    if (!invoice.tenantId) {
      throw new BadRequestException(
        'Tnenat data is missign in entered invoice'
      );
    }

    const [facilityData, tenantData] = await Promise.all([
      this.getContactData(facilityId, PersonalInfoModelTypeEnum.facility),
      this.getContactData(
        invoice.tenantId,
        PersonalInfoModelTypeEnum.tenant_info
      ),
    ]);
    const pdfData = await this.buildPdfData(
      rental,
      facilityData,
      tenantData,
      invoice
    );

    await this.mailService.sendEmail(
      {
        type: 'invoice',
        data: pdfData,
      },
      {
        email: 'madatyanh@gmail.com',
        toAdmin: false,
        hashOrUrl: '',
        setSupportLink: false,
        setLoginLink: false,
      }
    );

    return { pdfData };
  }

  private async getRentalDetails(invoice: Invoice): Promise<Rental | null> {
    const rentalId = invoice.rentalId;
    if (!rentalId) return null;

    return Rental.findOne({
      attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
      where: { id: rentalId },
      include: [
        {
          model: RentalMerchandise,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: Merchandises,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
              include: [
                {
                  model: FacilityMerchandise,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
                },
              ],
            },
          ],
        },
        {
          model: RentalInsurance,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
          include: [
            {
              model: InsuranceCompanyTiers,
              attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
              include: [
                {
                  model: InsuranceCompany,
                  attributes: {
                    exclude: ['createdAt', 'updatedAt', 'deletedAt'],
                  },
                },
              ],
            },
          ],
        },
        {
          model: UnitPackageType,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: Facility,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
        {
          model: Tenant,
          attributes: { exclude: ['createdAt', 'updatedAt', 'deletedAt'] },
        },
      ],
    });
  }

  private async getContactData(
    id: number,
    model:
      | PersonalInfoModelTypeEnum.tenant_info
      | PersonalInfoModelTypeEnum.facility
  ) {
    const [addressResult, phoneResult] = await Promise.all([
      this.personalInformationService.getPersonalInformationByModel(
        model,
        id,
        PersonalInfoTypeEnum.address
      ),
      this.personalInformationService.getPersonalInformationByModel(
        model,
        id,
        PersonalInfoTypeEnum.phone
      ),
    ]);

    return {
      address: addressResult?.[0] ?? {},
      phone: phoneResult?.[0] ?? {},
    };
  }

  private formatMoney(value: number): string {
    return `$${value.toFixed(2)}`;
  }

  private async buildPdfData(
    rental: any,
    facilityData: any,
    tenantData: any,
    invoice: Invoice
  ) {
    const rentalData = await this.rentalInvoiceService.getReservationTotal(
      rental.id
    );
    const data = {
      facility: {
        name: rental?.facility?.name ?? 'N/A',
        address: `${facilityData.address?.city ?? ''}, ${facilityData.address?.country ?? ''} - ${facilityData.address?.postalCode ?? ''}`,
        phoneNumber: `${facilityData.phone?.phoneCountryCode ?? ''}${facilityData.phone?.phoneNumber ?? ''}`,
      },
      tenant: {
        name: `${rental?.tenant?.firstName ?? ''} ${rental?.tenant?.lastName ?? ''}`.trim(),
        address: `${tenantData.address?.city ?? ''}, ${tenantData.address?.country ?? ''} - ${tenantData.address?.postalCode ?? ''}`,
        phoneNumber: `${tenantData.phone?.phoneCountryCode ?? ''}${tenantData.phone?.phoneNumber ?? ''}`,
      },
      total: this.formatMoney(invoice.totalPaid),
      date: dayjs(invoice.createdAt).format('YYYY-MM-DD'),
      dueDate: invoice.dueDate,
      table: {
        Rental: [
          {
            ...rentalData.unit,
            total: this.formatMoney(rentalData.unit.total),
          },
        ],
        Merchandise: rentalData.merchandise.map((item) => ({
          ...item,
          price: this.formatMoney(item.price),
          total: this.formatMoney(item.total),
        })),
        Fees: rentalData.fees.map((item: any) => ({
          ...item,
          total: this.formatMoney(item.total),
        })),
        Protection: rentalData.insurance.map((item) => ({
          ...item,
          total: this.formatMoney(item.total),
        })),
        Subtotal: {
          count: null,
          rate: this.formatMoney(rentalData.totalBeforeTaxes),
          discount: null,
          tax: this.formatMoney(rentalData.taxes),
          total: this.formatMoney(rentalData.total),
        },
      },
    };
    return data;
  }

  flattenInvoice(invoice: any): Record<string, any> {
    const tenant = invoice.tenant ?? {};
    const rental = invoice.rental ?? {};
    const facility = rental.facility ?? {};

    const totalAmount = invoice.totalAmount ?? 0;
    const totalPaid = invoice.totalPaid ?? 0;

    const formattedAmount = `$${(totalAmount / 100).toFixed(2)}`;
    const formattedDue = `$${((totalAmount - totalPaid) / 100).toFixed(2)}`;

    const dueDate = invoice.dueDate?.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const lastPaymentDate = invoice.lastPaymentDate
      ? invoice.lastPaymentDate?.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : null;

    const status =
      new Date(dueDate).getTime() < new Date().setHours(23, 59, 59, 999)
        ? 'Overdue'
        : 'Upcoming';

    return {
      invoiceId: invoice.id,
      firstname: tenant.firstName ?? '',
      lastname: tenant.lastName ?? '',
      email: tenant.email ?? '',

      dueDate,
      lastPaymentDate,

      status,
      totalAmount: formattedAmount,
      amountDue: formattedDue,

      rentalId: rental.id ?? '',
      facilityName: facility.name ?? '',

      accountFrom: `${tenant.firstName ?? ''} ${tenant.lastName ?? ''}`.trim(),
      accountTo: 'CubeWiser',
    };
  }
}
