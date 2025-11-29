import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SwaggerUI } from './swagger-ui-class';

export class SwaggerDocumentBuilder {
  constructor(
    private readonly app: INestApplication<any>,
    private readonly applicationUrl: string,
    private readonly swaggerUrl: string
  ) {}

  private buildConfig() {
    const docBuilder = new DocumentBuilder()
      .setTitle('Self Storage API')
      .setDescription('Self Storage Api Description')
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth('refreshToken');

    return docBuilder.build();
  }

  private createDocument() {
    const config = this.buildConfig();
    return SwaggerModule.createDocument(this.app, config);
  }

  public setupSwagger() {
    const document = this.createDocument();
    const swaggerUI = new SwaggerUI(this.applicationUrl);
    SwaggerModule.setup(
      this.swaggerUrl,
      this.app,
      document,
      swaggerUI.customOptions
    );
  }
}
