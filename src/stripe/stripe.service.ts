import { TwilioService } from '@/twilio/twilio.service';
import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MailService } from '@/mail/mail.service';
import Stripe from 'stripe';
import { envVar } from '@/config';
import {
  PaymentMethods,
  PaymentMethodTypesEnum,
} from '@/stripe/entities/payment-methods.entity';
import {
  PaymentTransaction,
  TransactionStatusEnum,
} from '@/stripe/entities/transactions.entity';
import { InvoiceTransactions } from '@/invoice/entities/invoice-transactions.entity';
import { InvoiceService } from '@/invoice/invoice.service';
import {
  ConfirmCardPaymentMethodDto,
  CreateCardSetupDto,
  PayWithCardDto,
  RefundPaymentDto,
} from './dtos/stripe.dto';
import { RentalInvoiceService } from '@/rental/rental_invoice.service';
import { Tenant } from '@/tenant/entities/tenant.entity';
import { WebsiteService } from '@/website/website.service';
import { Rental } from '@/rental/entities/rental.entity';

@Injectable()
export class StripeService {
  private stripe: Stripe;

  constructor(
    private readonly twilioService: TwilioService,
    private readonly mailService: MailService,
    private readonly rentalInvoiceService: RentalInvoiceService,
    @Inject(forwardRef(() => InvoiceService))
    private readonly invoiceService: InvoiceService,
    private readonly websiteService: WebsiteService
  ) {
    this.stripe = new Stripe(envVar.STRIPE.secretKey, {
      apiVersion: '2025-03-31.basil',
    });
  }

  async createVerificationSession(tenantId: number, companyId: number) {
    const session = await this.stripe.identity.verificationSessions.create({
      type: 'document',
      metadata: { tenantId: String(tenantId), companyId: String(companyId) },
    });

    return session.url;
  }

  async retrieveSession(sessionId: string) {
    return this.stripe.identity.verificationSessions.retrieve(sessionId);
  }

  async sendVerificationUrl(payload: {
    verificationUrl: string;
    email?: string;
    phoneNumber: string;
    sendingType: 'email' | 'phoneNumber';
    fullName: string;
  }) {
    const { sendingType, email, phoneNumber, fullName, verificationUrl } =
      payload;

    if (sendingType === 'phoneNumber') {
      return this.twilioService.sendSms(phoneNumber, verificationUrl);
    } else {
      return this.mailService.sendEmail(
        {
          type: 'verificationUrl',
          data: { fullName },
        },
        { email, hashOrUrl: verificationUrl }
      );
    }
  }

  async payWithSavedCard({
    rentalId,
    facilityId,
    paymentMethodId,
    metadata = {},
    currency,
    amount,
    transactionType,
  }: PayWithCardDto) {
    const paymentMethod = await PaymentMethods.findByPk(paymentMethodId);
    const invoice =
      await this.rentalInvoiceService.getExistingInvoiceOrCreate(rentalId);

    const tenant = await Tenant.findOne({
      where: {
        include: {
          model: Rental,
          where: {
            id: rentalId,
          },
        },
      },
    });

    if (!tenant) {
      throw new BadRequestException('Error during card payment');
    }

    if (!invoice) {
      throw new BadRequestException('Invoice is missing');
    }

    if (!paymentMethod) {
      throw new ConflictException('Payment method not found');
    }

    const { stripePaymentMethodId } = paymentMethod;

    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount,
        currency,
        customer: tenant.stripeCustomerId,
        payment_method: stripePaymentMethodId,
        off_session: true,
        confirm: true,
        metadata,
      });

      const transaction = await PaymentTransaction.create({
        type: transactionType,
        amount,
        currency: paymentIntent.currency,
        referenceNumber: paymentIntent.id,
        tenantId: paymentMethod.tenantId,
        paymentMethodId: paymentMethod.id,
        facilityId,
        status: TransactionStatusEnum.succeeded,
      });

      await this.invoiceService.applyInvoicePayment(
        invoice.id,
        amount,
        transaction.id
      );

      return {
        clientSecret: paymentIntent.client_secret,
        referenceId: paymentIntent.id,
        message: 'Payment successful',
      };
    } catch (error: unknown) {
      if (error instanceof Stripe.errors.StripeError) {
        const paymentIntent = error?.payment_intent;

        if (paymentIntent) {
          const failedTransaction = await PaymentTransaction.create({
            type: transactionType,
            transactionAmount: amount,
            currency: paymentIntent.currency || currency,
            referenceNumber: paymentIntent.id || null,
            tenantId: paymentMethod.tenantId,
            paymentMethodId: paymentMethod.id,
            facilityId,
            status: TransactionStatusEnum.failed,
          });

          await this.invoiceService.createFailedTransactionForInvoice(
            invoice.id,
            failedTransaction.id
          );
        }

        return {
          referenceId: paymentIntent?.id || null,
          message: 'Payment failed',
          error: error?.message,
        };
      }
    }
  }

  async createCardSetupIntent({ facilityId, tenantId }: CreateCardSetupDto) {
    const tenant = await Tenant.findByPk(tenantId);

    const webSite =
      await this.websiteService.getWebSiteByFacilityId(facilityId);

    if (!tenant || !webSite) {
      throw new NotFoundException('Required data from tenant is missing');
    }

    let customerDataId = null;

    if (tenant.stripeCustomerId) {
      customerDataId = tenant.stripeCustomerId;
    } else {
      const customer = await this.stripe.customers.create({
        email: tenant.email,
        metadata: {
          websiteId: String(webSite.id),
        },
      });

      await Tenant.update(
        { customerId: customer.id },
        { where: { id: tenant.id } }
      );
      customerDataId = customer.id;
    }

    const setupIntent = await this.stripe.setupIntents.create({
      customer: customerDataId,
      usage: 'off_session',
    });

    return {
      clientSecret: setupIntent.client_secret,
      customerId: customerDataId,
    };
  }

  async savePaymentMethod({
    tenantId,
    stripePaymentMethodId,
  }: ConfirmCardPaymentMethodDto) {
    const tenant = await Tenant.findByPk(tenantId);

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    if (!tenant.stripeCustomerId) {
      throw new BadRequestException(
        'Missing customer data for selected tenant'
      );
    }

    const paymentMethod = await this.stripe.paymentMethods.retrieve(
      stripePaymentMethodId
    );

    if (!paymentMethod.card) {
      throw new ConflictException(
        'Payment method does not contain card details'
      );
    }

    const incomingFingerprint = paymentMethod.card.fingerprint;

    const existingMethods = await this.stripe.paymentMethods.list({
      customer: tenant.stripeCustomerId,
      type: 'card',
    });

    const duplicate = existingMethods.data.find(
      (method) => method.card?.fingerprint === incomingFingerprint
    );

    if (duplicate) {
      throw new ConflictException('This card is already added.');
    }

    const primaryPayment = await PaymentMethods.findAll({
      where: { tenantId, isPrimary: true },
    });

    await PaymentMethods.create({
      tenantId,
      stripePaymentMethodId,
      last4: paymentMethod.card?.last4,
      brand: paymentMethod.card?.brand,
      type: PaymentMethodTypesEnum.card,
      isPrimary: primaryPayment.length === 0,
    });

    return {
      message: 'Payment method created',
    };
  }

  async getTenantDefaultPaymentMethod(tenantId: number) {
    const paymentMethod = await PaymentMethods.findOne({
      where: {
        tenantId,
        isPrimary: true,
      },
    });

    if (!paymentMethod) {
      throw new NotFoundException('Tenant primary payment method not found');
    }

    return paymentMethod;
  }

  async getTenantCards(tenantId: number) {
    if (!tenantId) {
      throw new BadRequestException('TenantId is required for get cards');
    }
    const cards = await PaymentMethods.findAll({
      where: { tenantId, type: 'card' },
      attributes: ['last4', 'brand', 'id', 'isPrimary'],
    });

    return cards;
  }

  async getTenantTransactions(tenantId: number) {
    if (!tenantId) {
      throw new BadRequestException('TenantId is required for get cards');
    }
    const transactions = await PaymentTransaction.findAll({
      where: { tenantId },
      include: [
        { model: PaymentMethods },
        {
          model: InvoiceTransactions,
        },
      ],
    });

    return transactions;
  }

  async refundPayment({
    paymentIntentId,
    tenantId,
    amount,
    reason,
  }: RefundPaymentDto) {
    if (!paymentIntentId || !tenantId) {
      throw new BadRequestException(
        'PaymentIntentId and TenantId are required'
      );
    }

    try {
      const refund = await this.stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount,
        reason,
      });

      const originalTransaction = await PaymentTransaction.findOne({
        where: { referenceNumber: paymentIntentId, tenantId },
      });

      if (!originalTransaction) {
        throw new BadRequestException('Original payment transaction not found');
      }

      const refundTransaction = await PaymentTransaction.create({
        type: 'refund',
        amount: refund.amount,
        currency: refund.currency,
        referenceNumber: refund.id,
        tenantId,
        paymentMethodId: originalTransaction.paymentMethodId,
        facilityId: originalTransaction.facilityId,
        status: TransactionStatusEnum.succeeded,
      });

      return {
        message: 'Refund processed successfully',
        refundId: refund.id,
        refundTransactionId: refundTransaction.id,
      };
    } catch (error: any) {
      throw new BadRequestException(
        error?.message || 'Refund could not be processed'
      );
    }
  }
}
