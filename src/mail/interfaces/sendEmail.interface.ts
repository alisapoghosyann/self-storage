export interface ISendEmail {
  toAdmin?: boolean;
  email?: string;
  hashOrUrl?: string;
  setSupportLink?: boolean;
  setLoginLink?: boolean;
}
