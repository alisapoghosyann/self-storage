import { HttpException, Injectable, Logger } from '@nestjs/common';
import * as util from 'util';
import * as dotenv from 'dotenv';
import axios from 'axios';
import * as qs from 'qs';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from '@nestjs/config';

dotenv.config();
const execPromise = util.promisify(require('child_process').exec);

@Injectable()
export class DeployService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService
  ) {}
  private logger = new Logger(DeployService.name);

  private readonly AZURE_CLIENT_ID =
    this.configService.get('AZURE_DNS.clientId');
  private readonly AZURE_CLIENT_SECRET = this.configService.get(
    'AZURE_DNS.clientSecret'
  );
  private readonly AZURE_SCOPE = this.configService.get('AZURE_DNS.scope');
  private readonly AZURE_TENANT_ID =
    this.configService.get('AZURE_DNS.tenantId');
  private readonly AZURE_RESOURCE_GROUP = this.configService.get(
    'AZURE_DNS.resourceGroup'
  );
  private readonly AZURE_SITE_NAME =
    this.configService.get('AZURE_DNS.siteName');
  private readonly AZURE_SUBSCRIPTION_ID = this.configService.get(
    'AZURE_DNS.subscriptionId'
  );

  private accessToken: string | null = null;
  private tokenExpiry: number | null = null;

  async deployToAzure(domain: string, companyId: number) {
    const accessToken = await this.getAccessToken();
    const url = `https://management.azure.com/subscriptions/${this.AZURE_SUBSCRIPTION_ID}/resourceGroups/${this.AZURE_RESOURCE_GROUP}/providers/Microsoft.Web/staticSites/${this.AZURE_SITE_NAME}/customDomains/${domain}?api-version=2022-09-01`;
    const body = {
      properties: {
        validationMethod: 'cname-delegation',
      },
    };

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    };

    try {
      const response = await firstValueFrom(
        this.httpService.put(url, body, { headers })
      );
      return {
        domain: `${domain}?companyId=${companyId}`,
      };
    } catch (error: any) {
      console.error(error.response?.data || error.message);
      throw new HttpException('Failed to create custom domain', 500);
    }
  }

  async getAccessToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    if (this.accessToken && this.tokenExpiry && now < this.tokenExpiry - 60) {
      return this.accessToken;
    }

    const url = `https://login.microsoftonline.com/${this.AZURE_TENANT_ID}/oauth2/v2.0/token`;

    const payload = {
      grant_type: 'client_credentials',
      client_id: this.AZURE_CLIENT_ID,
      client_secret: this.AZURE_CLIENT_SECRET,
      scope: this.AZURE_SCOPE,
    };

    try {
      const response = await axios.post(url, qs.stringify(payload), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });

      const { access_token, expires_in } = response.data;
      this.accessToken = access_token;
      this.tokenExpiry = now + expires_in;

      return access_token;
    } catch (error: any) {
      throw new Error(error);
    }
  }
}
