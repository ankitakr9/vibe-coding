export interface VpnUser {
  userId: number;
  username: string;
  fullName: string;
  email: string;
  department: string;
  role: 'ADMIN' | 'USER';
  virtualIp: string;
  active: boolean;
  passwordSalt: string;
  passwordHint: string;
  createdAt: string;
}

export type LogEventType = 'CONNECTED' | 'DISCONNECTED' | 'AUTH_FAILED' | 'ACCESS_REVOKED' | 'KICKED';
export type LogStatus = 'SUCCESS' | 'DENIED' | 'CLOSED';

export interface ConnectionLogEntry {
  logId: number;
  username: string;
  clientIp: string;
  virtualIp: string | null;
  cipherSuite: string;
  eventType: LogEventType;
  status: LogStatus;
  bytesSent: number;
  bytesReceived: number;
  notes: string;
  eventTime: string;
}

export interface TunnelMessage {
  id: string;
  sender: string;
  target: string;
  plaintext: string;
  ivBase64: string;
  ciphertextBase64: string;
  sha256DigestHex: string;
  wireFrame: string;
  sentAt: string;
}

export interface ActiveSession {
  username: string;
  fullName: string;
  virtualIp: string;
  clientIp: string;
  connectedAt: string;
  bytesSent: number;
  bytesReceived: number;
}

export const INITIAL_USERS: VpnUser[] = [
  {
    userId: 1,
    username: 'admin',
    fullName: 'Meera Kulkarni',
    email: 'meera.kulkarni@office.local',
    department: 'IT Security',
    role: 'ADMIN',
    virtualIp: '10.8.0.10',
    active: true,
    passwordSalt: 'T2ZmaWNlVlBOU2FsdDAxIQ==',
    passwordHint: 'Admin@123',
    createdAt: '2026-11-12 09:15:00',
  },
  {
    userId: 2,
    username: 'aarav.sharma',
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@office.local',
    department: 'Engineering',
    role: 'USER',
    virtualIp: '10.8.0.11',
    active: true,
    passwordSalt: 'RW5nU2FsdE9mZmljZTAyIQ==',
    passwordHint: 'Office@2026',
    createdAt: '2026-11-14 11:02:00',
  },
  {
    userId: 3,
    username: 'priya.nair',
    fullName: 'Priya Nair',
    email: 'priya.nair@office.local',
    department: 'Finance',
    role: 'USER',
    virtualIp: '10.8.0.12',
    active: true,
    passwordSalt: 'RmluU2FsdE9mZmljZTAzIQ==',
    passwordHint: 'Office@2026',
    createdAt: '2026-11-18 14:28:00',
  },
  {
    userId: 4,
    username: 'rohan.verma',
    fullName: 'Rohan Verma',
    email: 'rohan.verma@office.local',
    department: 'Operations',
    role: 'USER',
    virtualIp: '10.8.0.13',
    active: false,
    passwordSalt: 'T3BzU2FsdE9mZmljZTA0IQ==',
    passwordHint: 'Office@2026',
    createdAt: '2026-11-21 16:40:00',
  },
];

export const INITIAL_LOGS: ConnectionLogEntry[] = [
  {
    logId: 104,
    username: 'priya.nair',
    clientIp: '192.168.1.44',
    virtualIp: '10.8.0.12',
    cipherSuite: 'AES-256-GCM / RSA-2048',
    eventType: 'CONNECTED',
    status: 'SUCCESS',
    bytesSent: 1842,
    bytesReceived: 924,
    notes: 'RSA-2048 + AES-256-GCM handshake complete',
    eventTime: '2026-12-22 14:12:08',
  },
  {
    logId: 103,
    username: 'rohan.verma',
    clientIp: '203.0.113.78',
    virtualIp: null,
    cipherSuite: 'AES-256-GCM / RSA-2048',
    eventType: 'ACCESS_REVOKED',
    status: 'DENIED',
    bytesSent: 612,
    bytesReceived: 408,
    notes: 'VPN access has been revoked by admin',
    eventTime: '2026-12-22 13:47:22',
  },
  {
    logId: 102,
    username: 'aarav.sharma',
    clientIp: '192.168.1.29',
    virtualIp: '10.8.0.11',
    cipherSuite: 'AES-256-GCM / RSA-2048',
    eventType: 'DISCONNECTED',
    status: 'CLOSED',
    bytesSent: 12480,
    bytesReceived: 9310,
    notes: 'Session ended cleanly',
    eventTime: '2026-12-22 12:30:55',
  },
  {
    logId: 101,
    username: 'unknown.guest',
    clientIp: '198.51.100.19',
    virtualIp: null,
    cipherSuite: 'AES-256-GCM / RSA-2048',
    eventType: 'AUTH_FAILED',
    status: 'DENIED',
    bytesSent: 420,
    bytesReceived: 390,
    notes: 'Unknown username',
    eventTime: '2026-12-22 11:05:14',
  },
];

export function formatSqlTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
