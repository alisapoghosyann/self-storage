export const filterLinkData = (
  type: 'invitation' | 'reset' | 'uploadUrl' | 'expirationLink' | 'oneTimePass',
  hashOrUrl: string,
  FElink: string,
  email?: string
) => {
  switch (type) {
    case 'invitation':
      return `${FElink}/?hash=${hashOrUrl}&email=${encodeURIComponent(email as string)}`;
    case 'reset':
      return `${FElink}/password/reset/?resetHash=${hashOrUrl}&email=${email}`;
    case 'expirationLink':
      return `${FElink}/invitation/for=${email}`;
    case 'oneTimePass':
      return `${FElink}/otp/for=${email}`;
    default:
      return hashOrUrl;
  }
};
