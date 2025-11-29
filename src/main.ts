import * as bodyParser from 'body-parser';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import * as dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './exceptions/global-exception.filter';
import { SwaggerDocumentBuilder } from './swagger/swagger-document-builder';
import { createServer } from 'http';
import { WebsiteService } from './website/website.service';
import { WsGateway } from './ws/ws.service';
dotenv.config();

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
    bodyParser: true,
  });

  const domainService = app.get(WebsiteService);
  const expressApp = app.getHttpAdapter().getInstance();
  const server = createServer(expressApp);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const wsGateway = app.get(WsGateway);
  wss.on('connection', (socket) => {
    wsGateway.handleConnection(socket);
  });
  const configService = app.get(ConfigService);
  const PORT = configService.get<number>('PORT') || '4000';
  const HOST = configService.get<string>('WEBSITES_HOST');
  const CLIENT_PORT = configService.get<number>('CLIENT_PORT');

  app.enableCors({
    origin: async (origin: any, callback: any) => {
      if (!origin) return callback(null, true);

      try {
        const isAllowed = await domainService.isDomainAllowed(origin);
        if (isAllowed) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      } catch (err) {
        callback(new Error('CORS validation failed'));
      }
    },
    credentials: true,
  });

  if (process.env.NODE_ENV !== 'production') {
    const swaggerBuilder = new SwaggerDocumentBuilder(
      app,
      HOST as string,
      'api'
    );
    swaggerBuilder.setupSwagger();
  }

  app.use('/stripe/webhook', bodyParser.raw({ type: 'application/json' }));
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    })
  );
  app.use('/anvil/webhook', bodyParser.raw({ type: 'application/json' }));

  app.useGlobalFilters(new GlobalExceptionFilter());

  await app.init();
  server.listen(PORT, () => {
    Logger.log(`Port: ${PORT}`);
  });
}

bootstrap();
