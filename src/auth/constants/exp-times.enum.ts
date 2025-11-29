export enum ExpirationTimes {
  ACCESS_TOKEN = '1h',
  REFRESH_TOKEN = '24h',
  AUTH_TOKEN = '2h',
  RESET_TOKEN = '30m',
  UPLOAD_TOKEN = '48h',
}

export const companyExpirationTimes = {
  oneDay: '24 hours',
  oneWeek: '7 days',
};

export const cookieExpTimes = {
  accessToken: 1000 * 60 * 60 * 1,
  refreshToken: 1000 * 60 * 60 * 24,
};
