import { Injectable } from '@nestjs/common';
import { PaymentTransaction } from './entities/transactions.entity';
import { GetAllTransactionsQueryDto } from './dtos/query.dto';
import { WhereOptions } from 'sequelize';
import { Op } from 'sequelize';
import { PaymentMethods } from './entities/payment-methods.entity';
import { InvoiceTransactions } from '@/invoice/entities/invoice-transactions.entity';
import { Facility } from '@/facility/entities/facilities.entity';
import { Tenant } from '@/tenant/entities/tenant.entity';
import { Invoice } from '@/invoice/entities/invoice.entity';
import { InvoiceItem } from '@/invoice/entities/invoice-item.entity';

@Injectable()
export class TransactionService {
  // async refundPayment(paymentIntentId: string, amount?: number): Promise<Stripe.Refund> {
  //     return this.stripe.refunds.create({
  //         payment_intent: paymentIntentId,
  //         amount,
  //     });
  // }

  async getAllTransactions({
    search,
    transactionStatuses,
    page = 1,
    transactionTypes,
    pageSize = 10,
    paymentMethods,
    endDate,
    startDate,
    facilityIds,
    forCsv = false,
    allPages = true,
  }: GetAllTransactionsQueryDto) {
    const whereInput: WhereOptions<PaymentTransaction> = {
      ...(transactionStatuses && { status: { [Op.in]: transactionStatuses } }),
      ...(transactionTypes && {
        type: { [Op.in]: transactionTypes },
      }),
      ...(startDate && { createdAt: { [Op.gte]: startDate } }),
      ...(endDate && { createdAt: { [Op.lte]: endDate } }),
      ...(facilityIds && {
        facilityId: { [Op.in]: facilityIds },
      }),
    };

    const paymentMethodWhere: WhereOptions<PaymentMethods> = {
      ...(paymentMethods && {
        type: { [Op.in]: paymentMethods },
      }),
    };

    const tenantWhereInput: WhereOptions<Tenant> = {
      ...(search &&
        Number.isNaN(Number(search)) && {
          email: { [Op.iLike]: `%${search}%` },
        }),
    };

    const invoiceWhereInput: WhereOptions<Invoice> = {
      ...(search &&
        !Number.isNaN(Number(search)) && {
          rentalId: { [Op.eq]: Number(search) },
        }),
    };

    const queryOptions: any = {
      where: whereInput,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: PaymentTransaction,
          as: 'parentTransaction',
          required: false,
        },
        {
          model: PaymentMethods,
          where: paymentMethodWhere,
        },
        {
          model: InvoiceTransactions,
          include: [
            {
              model: InvoiceItem,
              required: false,
              include: [{ model: Invoice, where: invoiceWhereInput }],
            },
            { model: Invoice },
          ],
        },
        {
          model: Facility,
        },
        { model: Tenant, where: tenantWhereInput },
      ],
    };

    if (!allPages) {
      queryOptions.limit = pageSize;
      queryOptions.offset = (page - 1) * pageSize;
    }

    const { rows, count } =
      await PaymentTransaction.findAndCountAll(queryOptions);

    return {
      data: forCsv ? rows.map(this.flattenTransaction) : rows,
      total: count,
      currentPage: +page,
      totalPages: Math.ceil(count / pageSize),
    };
  }

  async getFirstTransactionDate() {
    const transaction = await PaymentTransaction.findOne({
      order: [['createdAt', 'ASC']],
    });

    if (!transaction) {
      return null;
    }

    return transaction.createdAt;
  }

  flattenTransaction(tx: any): Record<string, any> {
    const firstInvoiceTx = tx.invoiceTransactions?.[0];
    const invoiceItem = firstInvoiceTx?.invoiceItem;
    const invoice = invoiceItem?.invoice;

    const amountApplied = firstInvoiceTx?.amountApplied;
    const formattedAmount =
      amountApplied && !isNaN(amountApplied)
        ? `$${(amountApplied / 100).toFixed(2)}`
        : 'N/A';

    return {
      createdAt: tx.createdAt,
      status: tx.status,
      type: tx.type,
      card: `${tx.paymentMethod?.brand ?? ''} *${tx.paymentMethod?.last4 ?? ''}`,

      email: tx.tenant?.email ?? '',
      firstname: tx.tenant?.firstName ?? '',
      lastname: tx.tenant?.lastName ?? '',

      accountTo: 'CubeWiser',
      accountFrom: `${tx.tenant?.firstName ?? ''} *${tx.tenant?.lastName ?? ''}`,

      facility: tx.facility?.name ?? '',

      rentalId: invoice?.rentalId ?? '',
      invoiceId: firstInvoiceTx?.invoiceItemId ?? '',

      amountPaid: formattedAmount,
    };
  }
}
