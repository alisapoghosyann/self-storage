import { forwardRef, Module } from '@nestjs/common';
import { WsGateway } from './ws.service';
import { AuthModule } from '@/auth/auth.module';
import { UserModule } from '@/user/user.module';

@Module({
  imports: [forwardRef(() => AuthModule), forwardRef(() => UserModule)],
  providers: [WsGateway],
  exports: [WsGateway],
})
export class WsModule {}
