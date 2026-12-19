import {AuditEntry, PreviewEmail, PreviewUser} from '../types';

export function makeCiphertextPreview(seed: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let out = '';
  for (let i = 0; i < 64; i++) {
    hash = Math.imul(hash ^ (hash >>> 13), 1597334677);
    out += chars[Math.abs(hash) % chars.length];
  }
  return out + '==';
}

export const INITIAL_USERS: PreviewUser[] = [
  {
    id: 1,
    fullName: 'Elena Vance',
    email: 'elena.vance@postvault.local',
    role: 'ADMIN',
    enabled: true,
    createdAt: '2026-12-01 09:12',
    lastLoginAt: '2026-12-18 20:54',
  },
  {
    id: 2,
    fullName: 'Marcus Chen',
    email: 'marcus.chen@postvault.local',
    role: 'USER',
    enabled: true,
    createdAt: '2026-12-04 14:30',
    lastLoginAt: '2026-12-18 18:10',
  },
  {
    id: 3,
    fullName: 'Priya Nair',
    email: 'priya.nair@postvault.local',
    role: 'USER',
    enabled: true,
    createdAt: '2026-12-09 11:05',
    lastLoginAt: '2026-12-17 16:42',
  },
  {
    id: 4,
    fullName: 'David Okafor',
    email: 'david.okafor@postvault.local',
    role: 'USER',
    enabled: false,
    createdAt: '2026-12-10 08:20',
    lastLoginAt: '2026-12-12 09:15',
  },
];

export const INITIAL_EMAILS: PreviewEmail[] = [
  {
    id: 101,
    ownerEmail: 'elena.vance@postvault.local',
    folder: 'inbox',
    senderAddress: 'ops@mailrelay.example',
    recipientAddress: 'elena.vance@postvault.local',
    subject: 'SMTP TLS certificate rotation completed',
    body: 'The outbound relay certificate for smtp.example.com has been renewed and verified on port 587 with mandatory STARTTLS.\n\nNo changes are required in your Spring Boot application.yml configuration.\n\nRelay Operations Team',
    ciphertextPreview: makeCiphertextPreview('SMTP TLS certificate rotation completed'),
    messageUid: '<cert-20261218@mailrelay.example>',
    protocolUsed: 'POP3',
    deliveryStatus: 'RECEIVED',
    read: false,
    timestamp: '2026-12-18 20:42',
  },
  {
    id: 102,
    ownerEmail: 'elena.vance@postvault.local',
    folder: 'inbox',
    senderAddress: 'marcus.chen@postvault.local',
    recipientAddress: 'elena.vance@postvault.local',
    subject: 'Hibernate schema validation passed on MySQL 8.0.39',
    body: 'Hi Elena,\n\nI ran ddl-auto=validate against the staging MySQL 8 instance after applying schema.sql. All three tables (users, email_messages, security_audit_logs) and their indexes matched cleanly.\n\nLet me know when you want to test POP3 polling with UID deduplication.\n\nMarcus',
    ciphertextPreview: makeCiphertextPreview('Hibernate schema validation passed'),
    messageUid: '<schema-check-20261218@postvault.local>',
    protocolUsed: 'POP3',
    deliveryStatus: 'RECEIVED',
    read: false,
    timestamp: '2026-12-18 17:18',
  },
  {
    id: 103,
    ownerEmail: 'elena.vance@postvault.local',
    folder: 'inbox',
    senderAddress: 'security@postvault.local',
    recipientAddress: 'elena.vance@postvault.local',
    subject: 'Weekly Spring Security audit summary',
    body: 'Summary for the past 7 days:\n- Password encoder: BCrypt (cost factor 12)\n- Session fixation policy: migrateSession()\n- Content-Security-Policy enforced on all Thymeleaf templates\n- Zero unauthorized /admin/** access attempts recorded.',
    ciphertextPreview: makeCiphertextPreview('Weekly Spring Security audit summary'),
    messageUid: '<audit-w51@postvault.local>',
    protocolUsed: 'POP3',
    deliveryStatus: 'RECEIVED',
    read: true,
    timestamp: '2026-12-16 08:00',
  },
  {
    id: 104,
    ownerEmail: 'elena.vance@postvault.local',
    folder: 'sent',
    senderAddress: 'elena.vance@postvault.local',
    recipientAddress: 'priya.nair@postvault.local',
    ccAddresses: 'marcus.chen@postvault.local',
    subject: 'Re: POP3SSL port 995 firewall exception',
    body: 'Approved. Outbound TCP port 995 to pop.example.com is open on the staging subnet so MailService.syncInboxViaPop3() can fetch messages over SSL.\n\nElena',
    ciphertextPreview: makeCiphertextPreview('POP3SSL port 995 firewall exception'),
    messageUid: '<reply-995-20261217@postvault.local>',
    protocolUsed: 'SMTP',
    deliveryStatus: 'SENT',
    read: true,
    timestamp: '2026-12-17 15:26',
  },
  {
    id: 105,
    ownerEmail: 'elena.vance@postvault.local',
    folder: 'trash',
    senderAddress: 'digest@notifications.example',
    recipientAddress: 'elena.vance@postvault.local',
    subject: 'Old staging alert test message',
    body: 'Automated connectivity check sent during initial SMTP configuration. Safe to delete permanently.',
    ciphertextPreview: makeCiphertextPreview('Old staging alert test message'),
    messageUid: '<test-alert-001@notifications.example>',
    protocolUsed: 'POP3',
    deliveryStatus: 'RECEIVED',
    read: true,
    timestamp: '2026-12-11 11:04',
  },
];

export const POP3_SYNC_POOL: Array<Omit<PreviewEmail, 'id' | 'ownerEmail' | 'folder' | 'read' | 'timestamp' | 'ciphertextPreview'>> = [
  {
    senderAddress: 'priya.nair@postvault.local',
    recipientAddress: 'elena.vance@postvault.local',
    subject: 'CSRF verification passed on /mail/send and /admin/users',
    body: 'Confirmed that requests missing the Thymeleaf-injected _csrf token receive HTTP 403 Forbidden from Spring Security. Ready for final review.',
    messageUid: '<csrf-ok-901@postvault.local>',
    protocolUsed: 'POP3',
    deliveryStatus: 'RECEIVED',
  },
  {
    senderAddress: 'postmaster@mailrelay.example',
    recipientAddress: 'elena.vance@postvault.local',
    subject: 'Delivery receipt verified for batch notice',
    body: 'All outbound messages processed through MimeMessageHelper passed SPF/DKIM checks and were delivered over TLS 1.3.',
    messageUid: '<dlv-receipt-902@mailrelay.example>',
    protocolUsed: 'POP3',
    deliveryStatus: 'RECEIVED',
  },
];

export const INITIAL_AUDIT_LOGS: AuditEntry[] = [
  {
    id: 1,
    actorEmail: 'elena.vance@postvault.local',
    action: 'LOGIN_SUCCESS',
    details: 'Authenticated via Spring Security session.',
    timestamp: '2026-12-18 20:54',
  },
  {
    id: 2,
    actorEmail: 'elena.vance@postvault.local',
    action: 'INBOX_SYNC_POP3',
    details: 'Fetched 2 new message(s) via POP3.',
    timestamp: '2026-12-18 20:42',
  },
  {
    id: 3,
    actorEmail: 'elena.vance@postvault.local',
    action: 'ACCOUNT_DISABLED',
    details: 'Updated status for david.okafor@postvault.local',
    timestamp: '2026-12-12 14:08',
  },
  {
    id: 4,
    actorEmail: 'elena.vance@postvault.local',
    action: 'ADMIN_BOOTSTRAPPED',
    details: 'Initial administrator created via /setup.',
    timestamp: '2026-12-01 09:12',
  },
];
