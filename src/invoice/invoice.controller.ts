import { Controller, Param, Get, Query, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InvoiceService } from './invoice.service';
import { DatabaseService } from '@/database/database.service';

import { IsAuthAdmin } from '@/auth/decorators/auth.decorator';
import { CompanyIdDto } from '@/common';
import {
  FacilityInvoiceDto,
  GetAllInvoicesDto,
  InvoiceDto,
} from './invoice.dto';
import { TenantCompIdDto } from '@/tenant/dtos/index.dto';

@ApiTags('Invoice')
@Controller('invoice')
export class InvoiceController {
  constructor(
    private readonly invoiceService: InvoiceService,
    private readonly databaseService: DatabaseService
  ) {}

  @Get('/:companyId')
  @ApiOperation({
    summary: 'Get all company invoices with pagination',
  })
  @IsAuthAdmin()
  async getAllInvoices(
    @Query() query: GetAllInvoicesDto,
    @Param() param: CompanyIdDto
  ) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.invoiceService.getAllInvoices.bind(this.invoiceService),
      param.companyId
    );
    return wrapper(query);
  }

  @Get('/:companyId/:tenantId')
  @ApiOperation({ summary: 'Get invoice by Id' })
  @IsAuthAdmin()
  async getInvoiceById(@Param() params: TenantCompIdDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.invoiceService.getInvoiceById.bind(this.invoiceService),
      params.companyId
    );
    return wrapper(params.tenantId);
  }

  @Get('/byTenantId/:companyId/:invoiceId')
  @ApiOperation({ summary: 'Get invoice by tenant' })
  @IsAuthAdmin()
  async getInvoiceByTenantId(@Param() params: InvoiceDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.invoiceService.getInvoiceByTenantId.bind(this.invoiceService),
      params.companyId
    );
    return wrapper(params.invoiceId);
  }

  @Get('/:companyId/:invoiceId/:facilityId')
  @ApiOperation({ summary: 'Get invoice pdf data' })
  @IsAuthAdmin()
  async getInvoicePdf(@Param() param: FacilityInvoiceDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.invoiceService.getInvoicePdfData.bind(this.invoiceService),
      param.companyId
    );
    return wrapper(param.invoiceId, param.facilityId);
  }

  @Delete('/:companyId/:invoiceId')
  @IsAuthAdmin()
  @ApiOperation({ summary: 'Delete invoice' })
  async deleteInvoice(@Param() params: InvoiceDto) {
    const wrapper = await this.databaseService.wrapSwitch(
      this.invoiceService.deleteInvoice.bind(this.invoiceService),
      params.companyId
    );
    return wrapper(params.invoiceId);
  }
}
