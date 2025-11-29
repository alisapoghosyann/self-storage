import { forwardRef, Module } from '@nestjs/common';
import { SeederService } from './auth-seeder.service';
import { DatabaseService } from '@/database/database.service';
import { CompanyModule } from '@/company/company.module';
import { FacilitySeederService } from './facility-data-seeder.service';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { SeederController } from './seeder.controller';
import { AuthModule } from '@/auth/auth.module';

@Module({
  imports: [
    forwardRef(() => CompanyModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => AuthModule),
  ],
  exports: [SeederService, FacilitySeederService],
  controllers: [SeederController],
  providers: [SeederService, DatabaseService, FacilitySeederService],
})
export class SeedersModule {}
