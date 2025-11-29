import { BlobServiceClient, ContainerClient } from '@azure/storage-blob';
import {
  forwardRef,
  Module,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DataHandlerController } from './data-handler.controller';
import { DataHandlerService } from './data-handler.service';
import { AuthModule } from '@/auth/auth.module';
import { FacilityModule } from '@/facility/facility.module';
import { PermissionModule } from '@/permission/permission.module';
import { MerchandiseModule } from '@/merchandise/merchandise.module';
import { PersonalInformationModule } from '@/personal-information/personal-information.module';
import { JwtModule } from '@nestjs/jwt';
import { ExpirationTimes } from '@/auth/constants';
import { TenantModule } from '@/tenant/tenant.module';
import { AnvilModule } from '@/anvil/anvil.module';
import { DatabaseModule } from '@/database/database.module';
import { UserModule } from '@/user/user.module';
import { TemplateController } from '../template/template.controller';
import { S3Service } from './s3.service';

@Module({
  imports: [
    forwardRef(() => AuthModule),
    forwardRef(() => FacilityModule),
    forwardRef(() => PermissionModule),
    forwardRef(() => MerchandiseModule),
    forwardRef(() => PersonalInformationModule),
    forwardRef(() => TenantModule),
    forwardRef(() => AnvilModule),
    forwardRef(() => DatabaseModule),
    forwardRef(() => UserModule),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('TOKEN.uploadSecret'),
        signOptions: { expiresIn: ExpirationTimes.UPLOAD_TOKEN },
      }),
    }),
  ],
  providers: [
    DataHandlerService,
    S3Service,
    {
      provide: ContainerClient,
      useFactory: (configService: ConfigService) => {
        const connectionString = configService.get<string>(
          'AZURE_CLOUD.connectionString'
        );
        const containerName = configService.get<string>(
          'AZURE_CLOUD.containerName'
        );

        if (!connectionString || !containerName) {
          throw new ServiceUnavailableException(
            'Service unavailable: Unable to connect to Azure Cloud due to missing or incomplete configuration. Please check the Azure Cloud settings.'
          );
        }
        const blobServiceClient =
          BlobServiceClient.fromConnectionString(connectionString);
        return blobServiceClient.getContainerClient(containerName);
      },
      inject: [ConfigService],
    },
  ],
  exports: [DataHandlerService, S3Service],
  controllers: [DataHandlerController],
})
export class DataHandlerModule {}
