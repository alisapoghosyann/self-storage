import * as process from 'process';

interface IStripeConfig {
  secretKey: string;
  webhookSecret: string;
}

interface IJsonTokenEnv {
  accessSecret: string;
  refreshSecret: string;
  authSecret: string;
  uploadSecret: string;
}

interface ISendgridConfig {
  emailFrom: string;
  apiKey: string;
}

interface IAdminConfig {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
}

interface IDBConfigs {
  host: string;
  port: string;
  user: string;
  password: string;
  name: string;
}

interface IAnvilConfig {
  devKey: string;
  prodKey: string;
  pubCryptKey: string;
  privCryptKey: string;
  webhookToken: string;
}

interface ICloudConfig {
  connectionString: string;
  containerName: string;
  docContainerName: string;
  verifiedDocContainerName: string;
}
interface ISmartyProps {
  authId: string;
  authToken: string;
}

interface ITwilioConfig {
  accountSId: string;
  authToken: string;
  phoneNumber: string;
}

interface ISolaConfig {
  apiKey: string;
  IfieldKey: string;
}

interface IAzureDNSConfig {
  clientId: string;
  clientSecret: string;
  scope: string;
  tenantId: string;
  resourceGroup: string;
  siteName: string;
  subscriptionId: string;
}

interface IS3Config {
  keys: {
    access: string;
    secret: string;
  };
  objects: {
    docs: string;
    files: string;
    verifiedDocs: string;
  };
  storageInfo: {
    bucket: string;
    region: string;
  };
}

export interface ConfigProps {
  NODE_ENV: string;
  PORT: number;
  CLIENT_HOST: string;
  CLIENT_PORT: string;
  ADMIN: IAdminConfig;
  TOKEN: IJsonTokenEnv;
  STRIPE: IStripeConfig;
  AZURE_CLOUD: ICloudConfig;
  SENDGRID: ISendgridConfig;
  DB: IDBConfigs;
  SMARTY: ISmartyProps;
  TWILIO: ITwilioConfig;
  SOLA: ISolaConfig;
  ANVIL: IAnvilConfig;
  AZURE_DNS: IAzureDNSConfig;
  S3: IS3Config;
}

const getEnvVar = (key: string, fallback?: string): string => {
  const value = process.env[key];
  if (!value && !fallback) {
    throw new Error(`Missing environment variable: ${key}`);
  }

  return value || fallback || '';
};

const configs = (): ConfigProps => ({
  NODE_ENV: getEnvVar('NODE_ENV') || 'development',
  PORT: parseInt(getEnvVar('PORT'), 10) || 4000,
  CLIENT_HOST: getEnvVar('CLIENT_HOST'),
  CLIENT_PORT: getEnvVar('CLIENT_PORT'),
  AZURE_CLOUD: {
    connectionString: getEnvVar('AZURE_CLOUD_STRING'),
    containerName: getEnvVar('AZURE_CLOUD_CONTAINER_NAME'),
    docContainerName: getEnvVar('AZURE_CLOUD_DOCUMENTS_CONTAINER_NAME'),
    verifiedDocContainerName: getEnvVar(
      'AZURE_CLOUD_VERIFIED_DOCS_CONTAINER_NAME'
    ),
  },
  ADMIN: {
    email: getEnvVar('ADMIN_EMAIL'),
    password: getEnvVar('ADMIN_PASSWORD'),
    firstName: getEnvVar('ADMIN_FIRSTNAME'),
    lastName: getEnvVar('ADMIN_LASTNAME'),
    phoneNumber: getEnvVar('ADMIN_PHONE_NUMBER'),
  },
  DB: {
    host: getEnvVar('DB_HOST'),
    port: getEnvVar('DB_PORT'),
    user: getEnvVar('DB_USER'),
    password: getEnvVar('DB_PASSWORD'),
    name: getEnvVar('DB_NAME'),
  },
  TOKEN: {
    accessSecret: getEnvVar('JWT_ACCESS_SECRET'),
    refreshSecret: getEnvVar('JWT_REFRESH_SECRET'),
    authSecret: getEnvVar('JWT_AUTH_SECRET'),
    uploadSecret: getEnvVar('JWT_UPLOAD_SECRET'),
  },
  STRIPE: {
    secretKey: getEnvVar('STRIPE_SECRET_KEY'),
    webhookSecret: getEnvVar('STRIPE_WEBHOOK_SECRET'),
  },
  SENDGRID: {
    emailFrom: getEnvVar('SENDGRID_EMAIL_FROM'),
    apiKey: getEnvVar('SENDGRID_API_KEY'),
  },
  SMARTY: {
    authToken: getEnvVar('SMARTY_AUTH_TOKEN'),
    authId: getEnvVar('SMARTY_AUTH_ID'),
  },
  TWILIO: {
    accountSId: getEnvVar('TWILIO_ACCOUNT_SID'),
    phoneNumber: getEnvVar('TWILIO_PHONE_NUMBER'),
    authToken: getEnvVar('TWILIO_AUTH_TOKEN'),
  },
  SOLA: {
    apiKey: getEnvVar('SOLA_API_KEY'),
    IfieldKey: getEnvVar('IFIELD_DEV_KEY'),
  },
  ANVIL: {
    devKey: getEnvVar('ANVIL_DEV_KEY'),
    prodKey: getEnvVar('ANVIL_PROD_KEY'),
    pubCryptKey: getEnvVar('ANVIL_ENCRYPT_PUBLIC_KEY'),
    privCryptKey: getEnvVar('ANVIL_ENCRYPT_PRIVATE_KEY'),
    webhookToken: getEnvVar('ANVIL_WEBHOOK_TOKEN'),
  },
  AZURE_DNS: {
    clientId: getEnvVar('AZURE_CLIENT_ID'),
    clientSecret: getEnvVar('AZURE_CLIENT_SECRET'),
    scope: getEnvVar('AZURE_SCOPE'),
    tenantId: getEnvVar('AZURE_TENANT_ID'),
    resourceGroup: getEnvVar('AZURE_RESOURCE_GROUP'),
    siteName: getEnvVar('AZURE_SITE_NAME'),
    subscriptionId: getEnvVar('AZURE_SUBSCRIPTION_ID'),
  },
  S3: {
    keys: {
      access: getEnvVar('S3_ACCESS_KEY'),
      secret: getEnvVar('S3_SECRET_KEY'),
    },
    storageInfo: {
      bucket: getEnvVar('S3_BUCKET'),
      region: getEnvVar('AWS_REGION'),
    },
    objects: {
      docs: getEnvVar('S3_DOCS_OBJ'),
      files: getEnvVar('S3_FILES_OBJ'),
      verifiedDocs: getEnvVar('S3_VER_DOCS_OBJ'),
    },
  },
});

export const envVar = configs();
export default configs;
