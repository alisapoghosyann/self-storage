import { forwardRef, Module } from '@nestjs/common';
import { FeeController } from './fee.controller';
import { FeeService } from './fee.service';
import { DatabaseModule } from '@/database/database.module';
import { AuthModule } from '@/auth/auth.module';
import { PermissionModule } from '@/permission/permission.module';
import { UserModule } from '@/user/user.module';
import { FacilityModule } from '@/facility/facility.module';

@Module({
  imports: [
    forwardRef(() => DatabaseModule),
    forwardRef(() => AuthModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => UserModule),
    forwardRef(() => FacilityModule),
  ],
  controllers: [FeeController],
  providers: [FeeService],
  exports: [FeeService],
})
export class FeeModule {}
