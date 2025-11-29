type InvitationEmailData = {
  fullName: string;
  companyAdminFullName: string;
  companyName: string;
};

type FullNameEmailData = {
  fullName: string;
};

type RentalSignData = {
  fullName: string;
  unit: string;
  package: string;
  dimensions: string;
  type: string;
  moveInDate: string | undefined;
  totalDueMonthly: number;
  facilityName: string;
};

type ResetPasswordEmailData = {
  fullName: string;
  email: string;
};

type oneTimePassData = {
  fullName: string;
  oneTimePass: number;
  email: string;
};

type ExpirationLinkEmailData = {
  fullName: string;
  companyAdminFullName: string;
};

type TableData = {
  name: string;
  price: number;
  count: number;
  total: number | string;
};

type InfoData = {
  name: string;
  address: string;
  phoneNumber: string;
};

type InvoiceData = {
  total: string;
  date: string;
  dueDate: Date;
  facility: InfoData;
  tenant: InfoData;
  table: {
    Rental: {
      total: string;
      name: string | null;
      moveInDate: Date | undefined;
      moveOutDate: Date;
    }[];
    Merchandise: {
      price: string;
      total: string;
      name: string;
      count: number;
    }[];
    Fees: TableData[];
    Protection: { name: string; total: string }[];
    Subtotal: {
      rate: string;
      tax: string;
      total: string;
      count: number | string | null;
      discount: string | null;
    };
  };
};

export type TemplateType =
  | 'invitation'
  | 'reset'
  | 'oneTimePass'
  | 'expirationLink'
  | 'activation'
  | 'deactivation'
  | 'uploadUrl'
  | 'signUrl'
  | 'verificationUrl'
  | 'invoice';

export type EmailType =
  | { type: 'invitation'; data: InvitationEmailData }
  | { type: 'signUrl'; data: RentalSignData }
  | { type: 'reset'; data: ResetPasswordEmailData }
  | { type: 'oneTimePass'; data: oneTimePassData }
  | { type: 'expirationLink'; data: ExpirationLinkEmailData }
  | { type: 'activation'; data: FullNameEmailData }
  | { type: 'deactivation'; data: FullNameEmailData }
  | { type: 'uploadUrl'; data: FullNameEmailData }
  | { type: 'verificationUrl'; data: FullNameEmailData }
  | { type: 'invoice'; data: InvoiceData };
