import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import SendGrid from '@sendgrid/mail';
import Handlebars from 'handlebars';
import * as fs from 'node:fs';
import { EmailType } from './interfaces/email.types';
import { getTemplatePathByType } from './helpers/template.helper';
import { filterLinkData } from './helpers/link.helper';
import { getSubjectByType } from './helpers/subject.helper';
import { ISendEmail } from './interfaces/sendEmail.interface';

@Injectable()
export class MailService {
  emailFrom: string;
  adminFullName: string;
  adminEmail: string;
  FElink: string;
  BElink: string;
  supportLink: string;

  constructor(private readonly configService: ConfigService) {
    const sendGridKey = configService.get<string>('SENDGRID.apiKey');
    if (sendGridKey) {
      SendGrid.setApiKey(sendGridKey);
    }
    this.emailFrom = configService.get<string>('SENDGRID.emailFrom') as string;
    this.adminFullName = `${this.configService.get<string>('ADMIN.firstName')} ${this.configService.get<string>(
      'ADMIN.lastName'
    )}`;
    this.adminEmail = this.configService.get<string>('ADMIN.email') as string;
    const linkFEHost = String(this.configService.get<string>('CLIENT_HOST'));
    const linkFEPort = String(this.configService.get<string>('CLIENT_PORT'));
    const linkBEHost = String(this.configService.get<string>('WEBSITES_HOST'));
    const linkBEPort = String(this.configService.get<string>('PORT'));

    this.FElink =
      linkFEPort &&
      (linkFEHost.includes('localhost') || linkFEHost.includes('127.0.0.1'))
        ? `${linkFEHost}:${linkFEPort}`
        : (linkFEHost as string);

    this.BElink =
      linkBEPort &&
      (linkBEHost.includes('localhost') || linkBEHost.includes('127.0.0.1'))
        ? `${linkBEHost}:${linkBEPort}`
        : linkBEHost;

    this.supportLink = `${this.FElink}/support`;
  }

  async sendEmail(
    { type, data }: EmailType,
    { toAdmin, email, hashOrUrl, setSupportLink, setLoginLink }: ISendEmail
  ) {
    if (!email && !toAdmin) {
      return;
    }
    try {
      const filteredTemplateData: any = {
        ...data,
        imageUrl: `${this.BElink}/file/name?name=`,
      };

      const templatePath = getTemplatePathByType(type);

      if (setSupportLink) {
        filteredTemplateData.supportLink = this.supportLink;
      }

      if (setLoginLink) {
        filteredTemplateData.loginLink = `${this.FElink}/login`;
      }

      if (hashOrUrl) {
        filteredTemplateData.link = filterLinkData(
          type as any,
          hashOrUrl,
          this.FElink,
          email
        );
      }
      const template = fs.readFileSync(templatePath, 'utf-8');

      const compiledFile = Handlebars.compile(template);

      const htmlContent = compiledFile({
        ...filteredTemplateData,
      });

      const mail: SendGrid.MailDataRequired = {
        to: toAdmin ? this.adminEmail : email,
        from: this.emailFrom,
        subject: getSubjectByType(
          type,
          type === 'expirationLink' && data.fullName
        ),
        html: htmlContent,
      };

      await SendGrid.send(mail);
    } catch (error: any) {
      throw new HttpException(
        {
          status: error?.status || HttpStatus.INTERNAL_SERVER_ERROR,
          error: error?.message || 'An unexpected error occurred',
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
