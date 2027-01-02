export type UserRole = 'ROLE_ADMIN' | 'ROLE_DEVELOPER' | 'ROLE_REPORTER';

export type BugStatus = 'OPEN' | 'IN_PROGRESS' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';

export type BugPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface UserRecord {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  title: string;
  active: boolean;
  createdAt: string;
}

export interface ProjectRecord {
  id: number;
  code: string;
  name: string;
  description: string;
  leadId: number | null;
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
}

export interface BugComment {
  id: number;
  bugId: number;
  authorId: number;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
}

export interface BugHistoryEntry {
  id: number;
  bugId: number;
  actorName: string;
  field: string;
  oldValue: string;
  newValue: string;
  createdAt: string;
}

export interface BugRecord {
  id: number;
  bugKey: string;
  title: string;
  description: string;
  stepsToReproduce: string;
  environment: string;
  status: BugStatus;
  priority: BugPriority;
  projectId: number;
  reporterId: number;
  assigneeId: number | null;
  createdAt: string;
  updatedAt: string;
  comments: BugComment[];
  history: BugHistoryEntry[];
}

export interface DashboardSummary {
  totalBugs: number;
  openCount: number;
  inProgressCount: number;
  inReviewCount: number;
  resolvedCount: number;
  closedCount: number;
  criticalCount: number;
  unassignedCount: number;
  activeProjects: number;
  developerCount: number;
}

export interface SourceFileEntry {
  path: string;
  category: 'Build & Config' | 'SQL Schema' | 'Entities' | 'Repositories' | 'Security' | 'Services' | 'Controllers' | 'Thymeleaf UI';
  language: 'xml' | 'properties' | 'sql' | 'java' | 'html' | 'markdown';
  summary: string;
  content: string;
}

export type WorkspaceTab = 'overview' | 'issues' | 'board' | 'projects' | 'team' | 'source';

export const STATUS_OPTIONS: { value: BugStatus; label: string; colorClass: string; barClass: string }[] = [
  { value: 'OPEN', label: 'Open', colorClass: 'text-sky-700', barClass: 'bg-sky-600' },
  { value: 'IN_PROGRESS', label: 'In Progress', colorClass: 'text-amber-700', barClass: 'bg-amber-500' },
  { value: 'IN_REVIEW', label: 'In Review', colorClass: 'text-indigo-700', barClass: 'bg-indigo-600' },
  { value: 'RESOLVED', label: 'Resolved', colorClass: 'text-emerald-700', barClass: 'bg-emerald-600' },
  { value: 'CLOSED', label: 'Closed', colorClass: 'text-slate-500', barClass: 'bg-slate-400' },
];

export const PRIORITY_OPTIONS: { value: BugPriority; label: string; colorClass: string }[] = [
  { value: 'CRITICAL', label: 'Critical', colorClass: 'text-rose-700' },
  { value: 'HIGH', label: 'High', colorClass: 'text-amber-700' },
  { value: 'MEDIUM', label: 'Medium', colorClass: 'text-slate-700' },
  { value: 'LOW', label: 'Low', colorClass: 'text-slate-500' },
];

export const ROLE_LABELS: Record<UserRole, string> = {
  ROLE_ADMIN: 'Admin',
  ROLE_DEVELOPER: 'Developer',
  ROLE_REPORTER: 'Reporter',
};

export function getStatusMeta(status: BugStatus) {
  return STATUS_OPTIONS.find((s) => s.value === status) ?? STATUS_OPTIONS[0];
}

export function getPriorityMeta(priority: BugPriority) {
  return PRIORITY_OPTIONS.find((p) => p.value === priority) ?? PRIORITY_OPTIONS[2];
}
