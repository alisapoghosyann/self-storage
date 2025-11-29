import { TemplateType } from '../interfaces/email.types';

export const getSubjectByType = (
  type: TemplateType,
  fullName?: string | boolean
) => {
  switch (type) {
    case 'invitation':
      return 'Mail for Self Storage User';
    case 'reset':
      return 'Password Reset Request';
    case 'expirationLink':
      return `Invitation for ${fullName} expired`;
    case 'activation':
      return 'Notification about activation';
    case 'deactivation':
      return 'Notification about deactivation';
    case 'uploadUrl':
      return 'Document Verification';
    case 'verificationUrl':
      return ' Verify Identity';
    case 'oneTimePass':
      return 'One time password';
    default:
      return 'Mail from Self Storage';
  }
};
