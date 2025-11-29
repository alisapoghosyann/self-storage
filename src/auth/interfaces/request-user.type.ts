import { UserRoleType } from '@/user/user.type';

export interface IRequestUser {
  email: string;
  userId: number;
  role: UserRoleType;
  refreshToken?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: IRequestUser;
      cookies?: Record<string, any>;
    }
  }
}
