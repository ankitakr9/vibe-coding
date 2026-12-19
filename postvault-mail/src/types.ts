export type MailFolder = 'inbox' | 'sent' | 'trash';
export type MailProtocol = 'SMTP' | 'POP3';
export type UserRole = 'ADMIN' | 'USER';

export interface PreviewEmail {
  id: number;
  ownerEmail: string;
  folder: MailFolder;
  senderAddress: string;
  recipientAddress: string;
  ccAddresses?: string;
  subject: string;
  body: string;
  ciphertextPreview: string;
  messageUid: string;
  protocolUsed: MailProtocol;
  deliveryStatus: string;
  read: boolean;
  timestamp: string;
}

export interface PreviewUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  enabled: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuditEntry {
  id: number;
  actorEmail: string;
  action: string;
  details: string;
  timestamp: string;
}

export type WorkspaceTab = 'mailbox' | 'admin';
