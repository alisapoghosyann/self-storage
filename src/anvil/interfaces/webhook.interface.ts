export type Signer = {
  eid: string;
  name: string;
  email: string;
  status: 'sent' | 'viewed' | 'completed' | string;
  routingOrder: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  aliasId: string;
  clientUserId: string;
  payload: any | null;
};

export type EtchPacket = {
  eid: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type DocumentGroup = {
  eid: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type AnvilWebhookData = {
  eid: string;
  name: string;
  email: string;
  status: 'sent' | 'viewed' | 'completed' | string;
  routingOrder: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  aliasId: string;
  downloadZipURL?: string;
  clientUserId: string;
  payload: any | null;
  weldData: any | null;
  etchPacket: EtchPacket;
  documentGroup: DocumentGroup;
  signers: Signer[];
};
