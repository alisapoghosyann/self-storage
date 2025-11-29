import { forwardRef, Module } from '@nestjs/common';
import { TemplateService } from './template.service';
import { TemplateController } from './template.controller';
import { DataHandlerModule } from '@/data-handler/data-handler.module';
import { AuthModule } from '@/auth/auth.module';
import { DatabaseModule } from '@/database/database.module';

@Module({
  imports: [
    forwardRef(() => DataHandlerModule),
    forwardRef(() => AuthModule),
    forwardRef(() => DatabaseModule),
  ],
  controllers: [TemplateController],
  providers: [TemplateService],
  exports: [TemplateService],
})
export class TemplateModule {}
