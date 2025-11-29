export const USER_REPOSITORY = 'USER_REPOSITORY';
export const GLOBAL_COMPANIES_PORTAL_USERS_REPOSITORY =
  'GLOBAL_COMPANIES_PORTAL_USERS_REPOSITORY';
export interface IResponseMessage {
  message: string;
}

type UserResponseMsgKeys =
  | 'accountCreated'
  | 'notFound'
  | 'changed'
  | 'deleted'
  | 'alreadyExist'
  | 'updateSuccessful'
  | 'created'
  | 'invitationSent'
  | 'wrongEnteredPassword'
  | 'dataRetrieved';

export const userMsgs: Record<UserResponseMsgKeys, string> = {
  accountCreated: 'Account has been successfully created.',
  updateSuccessful: 'Account has been successfully updated.',
  notFound: 'User not found.',
  created: 'User has been successfully created.',
  changed: 'User data has been updated successfully.',
  deleted: 'User has been successfully deleted.',
  alreadyExist: 'A user with this email already exists.',
  invitationSent: 'Invitation to user successfully sent',
  wrongEnteredPassword: 'Entered Password was wrong',
  dataRetrieved: 'List of users retrieved successfully',
};
