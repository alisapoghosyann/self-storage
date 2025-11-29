import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TransactionService } from './transaction.service';
import { DatabaseService } from '@/database/database.service';
import { IsAuthAdmin } from '@/auth/decorators/auth.decorator';
import { CompanyIdDto } from '@/common';
import { GetAllTransactionsQueryDto } from './dtos/query.dto';

@ApiTags('Transactions')
@Controller('transactions')
export class TransactionController {
  constructor(
    private readonly transactionService: TransactionService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId')
  @IsAuthAdmin()
  async getAllTransactions(
    @Param() params: CompanyIdDto,
    @Query() query: GetAllTransactionsQueryDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.transactionService.getAllTransactions.bind(this.transactionService),
      params.companyId
    );

    return wrapper(query);
  }

  @Get('/first-transaction-date/:companyId')
  @IsAuthAdmin()
  async getFirstTransactionDate(@Param() params: CompanyIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.transactionService.getFirstTransactionDate.bind(
        this.transactionService
      ),
      params.companyId
    );

    return wrapper();
  }
}
