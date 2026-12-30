export type Role = 'ROLE_ADMIN' | 'ROLE_USER';

export type CaseStatus = 'OPEN' | 'UNDER_INVESTIGATION' | 'CHARGESHEET_FILED' | 'CLOSED';

export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ComplaintStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'CONVERTED_TO_FIR' | 'REJECTED';

export type WorkspaceView =
  | 'overview'
  | 'crimes'
  | 'firs'
  | 'complaints'
  | 'search'
  | 'audit'
  | 'source'
  | 'architecture';

export interface AppUser {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  badgeNumber?: string;
  phone: string;
}

export interface CrimeRecord {
  id: number;
  caseId: string;
  title: string;
  category: string;
  severity: SeverityLevel;
  status: CaseStatus;
  location: string;
  incidentDate: string;
  penalSection: string;
  suspectInfo: string;
  assignedOfficer: string;
  description: string;
  createdAt: string;
}

export interface FirRecord {
  id: number;
  firNumber: string;
  crimeRecordId: number;
  caseId: string;
  policeStation: string;
  filedByName: string;
  officerInCharge: string;
  filedDate: string;
  status: CaseStatus;
  summary: string;
}

export interface Complaint {
  id: number;
  complaintId: string;
  submittedByEmail: string;
  submittedByName: string;
  title: string;
  category: string;
  location: string;
  incidentDate: string;
  contactPhone: string;
  description: string;
  status: ComplaintStatus;
  adminRemarks?: string;
  linkedFirNumber?: string;
  createdAt: string;
}

export interface AuditLog {
  id: number;
  timestamp: string;
  actorEmail: string;
  actorRole: Role;
  action: string;
  entityType: string;
  entityRef: string;
  details: string;
}

export interface ProjectFileMeta {
  path: string;
  size: number;
  language: string;
}

export interface ProjectFilesResponse {
  projectName: string;
  stack: string[];
  fileCount: number;
  files: ProjectFileMeta[];
}
