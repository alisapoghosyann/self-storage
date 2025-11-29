export interface IResponseMessage {
  message: string;
}

export interface ILoginResponse {
  message: string;
  userId: number;
  accessToken: string;
}

type AuthResponseKeys =
  | 'loginSuccessful'
  | 'invalidEmailOrPassword'
  | 'notFound'
  | 'tokenUpdated'
  | 'codeExpired'
  | 'accessDenied'
  | 'refreshTokenExpired'
  | 'missingTokenPayload'
  | 'logoutSuccessful'
  | 'tokenMissing'
  | 'accessTokenExpired'
  | 'authTokenExpired'
  | 'resetPassRequestSent'
  | 'tokenCorrect'
  | 'tokenExpired'
  | 'passwordRequired'
  | 'invalidToken'
  | 'passwordIsSame'
  | 'passwordChanged'
  | 'userEndHisRegistration'
  | 'inactiveAccount';

export const authMsgs: Record<AuthResponseKeys, string> = {
  loginSuccessful: 'You have signed in successfully.',
  tokenUpdated: 'Your token has been refreshed successfully.',
  logoutSuccessful: 'You have signed out successfully.',
  resetPassRequestSent: 'A password reset link has been sent to your email.',
  passwordChanged: 'Your password has been changed successfully.',
  tokenCorrect: 'The token provided is valid.',

  // Errors
  invalidEmailOrPassword: 'The email or password entered is incorrect.',
  tokenMissing: 'A token is required but was not provided.',
  notFound: 'The specified user could not be found.',
  codeExpired: 'The verification code has expired. Please request a new one.',
  accessDenied: 'You do not have permission to access this resource.',
  accessTokenExpired: 'Your access token has expired or is invalid.',
  refreshTokenExpired: 'Your refresh token has expired or is invalid.',
  missingTokenPayload: 'Required fields are missing from the token payload.',
  authTokenExpired:
    'Your authentication token has expired. Please log in again.',
  tokenExpired: 'The token has expired. Please request a new one.',
  passwordRequired: 'A password is required for this action.',
  invalidToken: 'The token provided is invalid.',
  passwordIsSame: 'The new password cannot be the same as the old password.',
  userEndHisRegistration:
    'The current user has already completed their registration',
  inactiveAccount:
    'The user account is inactive. Please contact support for further assistance.',
};
