import { Module, forwardRef } from '@nestjs/common';
import { CompanyController } from './company.controller';
import { CompanyService } from './company.service';
import { DatabaseModule } from '@/database/database.module';
import { ConfigModule } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { GlobalCompany } from './entities/global_companies.entity';
import { JwtModule } from '@nestjs/jwt';
import { AccessTokenGuard } from '@/auth/guards/access-token.guard';
import { PermissionModule } from '@/permission/permission.module';
import { DatabaseService } from '@/database/database.service';
import { SeedersModule } from '@/seeders/seeders.module';
import { AuthModule } from '@/auth/auth.module';
import { UserModule } from '@/user/user.module';
import { DataHandlerModule } from '@/data-handler/data-handler.module';

@Module({
  imports: [
    PermissionModule,
    SeedersModule,
    ConfigModule.forRoot(),
    forwardRef(() => DataHandlerModule),
    forwardRef(() => DatabaseModule),
    SequelizeModule.forFeature([GlobalCompany]),
    JwtModule.register({}),
    forwardRef(() => AuthModule),
    forwardRef(() => UserModule),
  ],
  controllers: [CompanyController],
  providers: [CompanyService, AccessTokenGuard, DatabaseService],
  exports: [CompanyService],
})
export class CompanyModule {}
