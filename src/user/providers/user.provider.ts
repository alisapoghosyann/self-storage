import {
  GLOBAL_COMPANIES_PORTAL_USERS_REPOSITORY,
  USER_REPOSITORY,
} from '../constants';
import { PortalUser } from '../entities/portal_users.entity';
import { GlobalCompaniesPortalUsers } from '../entities/global_companies_portal_users.entity';

export const usersProviders = [
  {
    provide: USER_REPOSITORY,
    useValue: PortalUser,
  },
  {
    provide: GLOBAL_COMPANIES_PORTAL_USERS_REPOSITORY,
    useValue: GlobalCompaniesPortalUsers,
  },
];
