import { RentalService } from '@/rental/rental.service';
import { RentalInvoiceService } from '@/rental/rental_invoice.service';
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

@Injectable()
export class TasksService {
  constructor(private readonly rentalInvoiceService: RentalInvoiceService) {}
  private readonly logger = new Logger(TasksService.name);

  @Cron('0 0 * * *')
  async handleTenDaysBeforeNextMonth() {
    const today = new Date();
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    const targetDate = new Date(nextMonth);
    targetDate.setDate(targetDate.getDate() - 10);

    const isToday =
      today.getFullYear() === targetDate.getFullYear() &&
      today.getMonth() === targetDate.getMonth() &&
      today.getDate() === targetDate.getDate();

    if (isToday) {
      this.logger.debug('✅ Today is 10 days before next month — running task');
      this.rentalInvoiceService.addInvoicesToActiveRentals();
    }
  }
}
