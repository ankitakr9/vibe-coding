import { AppUser, AuditLog, Complaint, CrimeRecord, FirRecord } from './types';

export const DEMO_USERS: Record<'admin' | 'citizen', AppUser> = {
  admin: {
    id: 1,
    fullName: 'Insp. Rajesh Kulkarni',
    email: 'admin@crms.gov',
    role: 'ROLE_ADMIN',
    badgeNumber: 'BDG-4021',
    phone: '555-0101',
  },
  citizen: {
    id: 2,
    fullName: 'Ananya Deshmukh',
    email: 'citizen@crms.gov',
    role: 'ROLE_USER',
    phone: '555-0194',
  },
};

export const INITIAL_CRIMES: CrimeRecord[] = [
  {
    id: 1,
    caseId: 'CR-2026-0142',
    title: 'Commercial Warehouse Break-In at Dockyard Road',
    category: 'Burglary',
    severity: 'HIGH',
    status: 'UNDER_INVESTIGATION',
    location: 'Sector 14, Dockyard Road',
    incidentDate: '2026-12-18',
    penalSection: 'IPC 457 / 380',
    suspectInfo: 'Two unidentified individuals captured on gate CCTV',
    assignedOfficer: 'Insp. Rajesh Kulkarni',
    description: 'Forced entry reported at electronics storage bay overnight. Serial logs for stolen inventory submitted for tracking.',
    createdAt: '2026-12-18T10:15:00Z',
  },
  {
    id: 2,
    caseId: 'CR-2026-0145',
    title: 'UPI Phishing & Unauthorized Account Transfer',
    category: 'Cybercrime',
    severity: 'MEDIUM',
    status: 'OPEN',
    location: 'Central Business District',
    incidentDate: '2026-12-22',
    penalSection: 'IT Act 66D / IPC 420',
    suspectInfo: 'Beneficiary account traced to mule KYC profile',
    assignedOfficer: 'Sub-Insp. Meera Nair',
    description: 'Victim received spoofed utility billing SMS resulting in unauthorized transfer of INR 48,500.',
    createdAt: '2026-12-22T14:40:00Z',
  },
  {
    id: 3,
    caseId: 'CR-2026-0138',
    title: 'Two-Wheeler Theft Outside Metro Station',
    category: 'Auto Theft',
    severity: 'LOW',
    status: 'CHARGESHEET_FILED',
    location: 'Westgate Metro Parking Lot B',
    incidentDate: '2026-12-09',
    penalSection: 'IPC 379',
    suspectInfo: 'Suspect apprehended during checkpoint inspection',
    assignedOfficer: 'Insp. Vikram Rathore',
    description: 'Registered commuter scooter stolen between 09:00 and 18:30. Vehicle recovered intact and charge sheet filed.',
    createdAt: '2026-12-09T19:20:00Z',
  },
  {
    id: 4,
    caseId: 'CR-2026-0131',
    title: 'Retail Counter Vandalism & Cash Drawer Tampering',
    category: 'Property Damage',
    severity: 'MEDIUM',
    status: 'CLOSED',
    location: '112 Market Avenue, North Zone',
    incidentDate: '2026-11-29',
    penalSection: 'IPC 427 / 380',
    suspectInfo: 'Former contractor identified and restitution ordered',
    assignedOfficer: 'Sub-Insp. Meera Nair',
    description: 'Glass entrance panel damaged after closing hours. Case resolved following forensic confirmation and magistrate order.',
    createdAt: '2026-11-29T08:05:00Z',
  },
];

export const INITIAL_FIRS: FirRecord[] = [
  {
    id: 1,
    firNumber: 'FIR-2026-0881',
    crimeRecordId: 1,
    caseId: 'CR-2026-0142',
    policeStation: 'Harbor Central Police Station',
    filedByName: 'Suresh Mehta',
    officerInCharge: 'Insp. Rajesh Kulkarni',
    filedDate: '2026-12-18',
    status: 'UNDER_INVESTIGATION',
    summary: 'First Information Report registered upon receipt of inventory loss statement and CCTV footage.',
  },
  {
    id: 2,
    firNumber: 'FIR-2026-0874',
    crimeRecordId: 3,
    caseId: 'CR-2026-0138',
    policeStation: 'Westgate Division Station',
    filedByName: 'Rohan Verma',
    officerInCharge: 'Insp. Vikram Rathore',
    filedDate: '2026-12-10',
    status: 'CHARGESHEET_FILED',
    summary: 'Formal FIR logged for vehicle theft. Recovery memo attached prior to court submission.',
  },
];

export const INITIAL_COMPLAINTS: Complaint[] = [
  {
    id: 1,
    complaintId: 'CMP-2026-0311',
    submittedByEmail: 'citizen@crms.gov',
    submittedByName: 'Ananya Deshmukh',
    title: 'Repeated Trespassing & Property Damage on Oak Lane',
    category: 'Property Damage',
    location: '22 Oak Lane, Greenfield',
    incidentDate: '2026-12-26',
    contactPhone: '555-0194',
    description: 'Rear boundary lock tampered with twice this week. Requesting patrol inspection and formal complaint logging.',
    status: 'SUBMITTED',
    createdAt: '2026-12-26T16:12:00Z',
  },
  {
    id: 2,
    complaintId: 'CMP-2026-0298',
    submittedByEmail: 'citizen@crms.gov',
    submittedByName: 'Ananya Deshmukh',
    title: 'Stolen Delivery Package & Lobby Entry Misuse',
    category: 'Theft',
    location: 'Cedar Heights Apartments, Block A',
    incidentDate: '2026-12-14',
    contactPhone: '555-0194',
    description: 'Electronics parcel signed off using false intercom access. Building security footage preserved for 30 days.',
    status: 'UNDER_REVIEW',
    adminRemarks: 'Assigned to beat constable for CCTV verification.',
    createdAt: '2026-12-14T11:30:00Z',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 1,
    timestamp: '2026-12-26 16:12',
    actorEmail: 'citizen@crms.gov',
    actorRole: 'ROLE_USER',
    action: 'SUBMIT_COMPLAINT',
    entityType: 'Complaint',
    entityRef: 'CMP-2026-0311',
    details: 'Citizen filed complaint for Oak Lane trespassing.',
  },
  {
    id: 2,
    timestamp: '2026-12-22 14:40',
    actorEmail: 'admin@crms.gov',
    actorRole: 'ROLE_ADMIN',
    action: 'CREATE_CRIME',
    entityType: 'CrimeRecord',
    entityRef: 'CR-2026-0145',
    details: 'Logged cybercrime phishing report under IT Act 66D.',
  },
  {
    id: 3,
    timestamp: '2026-12-18 11:05',
    actorEmail: 'admin@crms.gov',
    actorRole: 'ROLE_ADMIN',
    action: 'ISSUE_FIR',
    entityType: 'FirRecord',
    entityRef: 'FIR-2026-0881',
    details: 'Linked FIR to case CR-2026-0142.',
  },
  {
    id: 4,
    timestamp: '2026-12-18 10:15',
    actorEmail: 'admin@crms.gov',
    actorRole: 'ROLE_ADMIN',
    action: 'CREATE_CRIME',
    entityType: 'CrimeRecord',
    entityRef: 'CR-2026-0142',
    details: 'Created burglary record for Dockyard Road warehouse.',
  },
];

export function formatEnumLabel(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getStatusTextClass(status: string): string {
  switch (status) {
    case 'OPEN':
    case 'SUBMITTED':
      return 'text-amber-700 font-medium';
    case 'UNDER_INVESTIGATION':
    case 'UNDER_REVIEW':
      return 'text-blue-700 font-medium';
    case 'CHARGESHEET_FILED':
    case 'CONVERTED_TO_FIR':
    case 'CLOSED':
      return 'text-emerald-700 font-medium';
    case 'REJECTED':
    case 'CRITICAL':
    case 'HIGH':
      return 'text-red-700 font-medium';
    default:
      return 'text-slate-600';
  }
}
