import { forwardRef, Module } from '@nestjs/common';
import { AnvilService } from './anvil.service';
import { ConfigModule } from '@nestjs/config';
import { AnvilController } from './anvil.controller';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { HttpModule } from '@nestjs/axios';
import { TenantModule } from '@/tenant/tenant.module';

@Module({
  imports: [
    HttpModule,
    ConfigModule,
    forwardRef(() => DataHandlerModule),
    forwardRef(() => TenantModule),
  ],
  providers: [AnvilService],
  controllers: [AnvilController],
  exports: [AnvilService],
})
export class AnvilModule {}
