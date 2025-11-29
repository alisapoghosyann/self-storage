export type AtLeastOne<T, K extends keyof T = keyof T> = Partial<T> &
  { [P in K]: Required<Pick<T, P>> }[K];

export type PUserGetType = AtLeastOne<{
  userId?: number;
  email?: string;
  portalUserId?: number;
  registerToken?: string;
}>;

export enum UserRoleEnum {
  COMPANY_ADMIN = 'companyAdmin',
  SUPER_ADMIN = 'superAdmin',
  USER = 'user',
}

export type UserRoleType = (typeof UserRoleEnum)[keyof typeof UserRoleEnum];
