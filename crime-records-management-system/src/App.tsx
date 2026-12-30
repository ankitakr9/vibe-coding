/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  FileText,
  History,
  LayoutDashboard,
  Menu,
  MessageSquareWarning,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  AppUser,
  AuditLog,
  Complaint,
  ComplaintStatus,
  CrimeRecord,
  FirRecord,
  WorkspaceView,
} from './types';
import {
  DEMO_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_COMPLAINTS,
  INITIAL_CRIMES,
  INITIAL_FIRS,
  formatEnumLabel,
  getStatusTextClass,
} from './seedData';
import { CrimeRecordsView } from './components/CrimeRecordsView';
import { FirRegistryView } from './components/FirRegistryView';
import { ComplaintsView } from './components/ComplaintsView';
import { AuditLogsView, SearchView } from './components/SearchAndAuditView';

const STORAGE_KEY = 'crms_workspace_state_v1';

interface PersistedState {
  crimes: CrimeRecord[];
  firs: FirRecord[];
  complaints: Complaint[];
  auditLogs: AuditLog[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.crimes) &&
        Array.isArray(parsed.firs) &&
        Array.isArray(parsed.complaints) &&
        Array.isArray(parsed.auditLogs)
      ) {
        return {
          crimes: parsed.crimes,
          firs: parsed.firs,
          complaints: parsed.complaints,
          auditLogs: parsed.auditLogs,
        };
      }
    }
  } catch {
    // Fall back to default seeded dataset
  }
  return {
    crimes: INITIAL_CRIMES,
    firs: INITIAL_FIRS,
    complaints: INITIAL_COMPLAINTS,
    auditLogs: INITIAL_AUDIT_LOGS,
  };
}

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const VIEW_LABELS: Record<WorkspaceView, string> = {
  overview: 'Overview',
  crimes: 'Crime Records',
  firs: 'FIR Registry',
  complaints: 'Complaints',
  search: 'Search Records',
  audit: 'Audit Logs',
  source: 'Source Explorer',
  architecture: 'Schema & RBAC',
};

const ADMIN_ONLY_VIEWS = new Set<WorkspaceView>(['crimes', 'firs', 'audit']);

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [roleKey, setRoleKey] = useState<'admin' | 'citizen'>('admin');
  const [view, setView] = useState<WorkspaceView>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentUser: AppUser = DEMO_USERS[roleKey];
  const isAdmin = currentUser.role === 'ROLE_ADMIN';

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  function addAudit(
    logs: AuditLog[],
    action: string,
    entityType: string,
    entityRef: string,
    details: string
  ): AuditLog[] {
    const nextId = logs.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const entry: AuditLog = {
      id: nextId,
      timestamp: nowStamp(),
      actorEmail: currentUser.email,
      actorRole: currentUser.role,
      action,
      entityType,
      entityRef,
      details,
    };
    return [entry, ...logs];
  }

  function handleCreateCrime(data: Omit<CrimeRecord, 'id' | 'createdAt'>) {
    setState((prev) => {
      const nextId = prev.crimes.reduce((max, c) => Math.max(max, c.id), 0) + 1;
      const record: CrimeRecord = { ...data, id: nextId, createdAt: new Date().toISOString() };
      return {
        ...prev,
        crimes: [record, ...prev.crimes],
        auditLogs: addAudit(prev.auditLogs, 'CREATE_CRIME', 'CrimeRecord', record.caseId, `Created ${record.title}`),
      };
    });
  }

  function handleUpdateCrime(id: number, data: Omit<CrimeRecord, 'id' | 'createdAt'>) {
    setState((prev) => ({
      ...prev,
      crimes: prev.crimes.map((c) => (c.id === id ? { ...c, ...data } : c)),
      auditLogs: addAudit(
        prev.auditLogs,
        'UPDATE_CRIME',
        'CrimeRecord',
        data.caseId,
        `Updated status to ${data.status}`
      ),
    }));
  }

  function handleDeleteCrime(id: number) {
    setState((prev) => {
      const target = prev.crimes.find((c) => c.id === id);
      if (!target) return prev;
      return {
        ...prev,
        crimes: prev.crimes.filter((c) => c.id !== id),
        firs: prev.firs.filter((f) => f.crimeRecordId !== id),
        auditLogs: addAudit(prev.auditLogs, 'DELETE_CRIME', 'CrimeRecord', target.caseId, 'Deleted record and linked FIR.'),
      };
    });
  }

  function handleCreateFir(data: Omit<FirRecord, 'id'>) {
    setState((prev) => {
      const nextId = prev.firs.reduce((max, f) => Math.max(max, f.id), 0) + 1;
      const record: FirRecord = { ...data, id: nextId };
      return {
        ...prev,
        firs: [record, ...prev.firs],
        auditLogs: addAudit(prev.auditLogs, 'ISSUE_FIR', 'FirRecord', record.firNumber, `Linked FIR to ${record.caseId}`),
      };
    });
  }

  function handleDeleteFir(id: number) {
    setState((prev) => {
      const target = prev.firs.find((f) => f.id === id);
      if (!target) return prev;
      return {
        ...prev,
        firs: prev.firs.filter((f) => f.id !== id),
        auditLogs: addAudit(prev.auditLogs, 'DELETE_FIR', 'FirRecord', target.firNumber, 'Deleted FIR entry.'),
      };
    });
  }

  function handleSubmitComplaint(data: {
    title: string;
    category: string;
    location: string;
    incidentDate: string;
    contactPhone: string;
    description: string;
  }) {
    setState((prev) => {
      const nextId = prev.complaints.reduce((max, c) => Math.max(max, c.id), 0) + 1;
      const code = `CMP-2026-${String(311 + nextId).padStart(4, '0')}`;
      const record: Complaint = {
        id: nextId,
        complaintId: code,
        submittedByEmail: currentUser.email,
        submittedByName: currentUser.fullName,
        title: data.title,
        category: data.category,
        location: data.location,
        incidentDate: data.incidentDate,
        contactPhone: data.contactPhone,
        description: data.description,
        status: 'SUBMITTED',
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        complaints: [record, ...prev.complaints],
        auditLogs: addAudit(prev.auditLogs, 'SUBMIT_COMPLAINT', 'Complaint', code, `Citizen submitted: ${data.title}`),
      };
    });
  }

  function handleUpdateComplaintStatus(id: number, status: ComplaintStatus, remarks: string) {
    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === id);
      if (!target) return prev;
      return {
        ...prev,
        complaints: prev.complaints.map((c) =>
          c.id === id ? { ...c, status, adminRemarks: remarks } : c
        ),
        auditLogs: addAudit(prev.auditLogs, 'REVIEW_COMPLAINT', 'Complaint', target.complaintId, `Set status to ${status}`),
      };
    });
  }

  function handleConvertComplaintToFir(id: number) {
    setState((prev) => {
      const cmp = prev.complaints.find((c) => c.id === id);
      if (!cmp || cmp.linkedFirNumber) return prev;
      const nextCrimeId = prev.crimes.reduce((max, c) => Math.max(max, c.id), 0) + 1;
      const nextFirId = prev.firs.reduce((max, f) => Math.max(max, f.id), 0) + 1;
      const suffix = String(890 + nextFirId).padStart(4, '0');
      const caseId = `CR-2026-${suffix}`;
      const firNumber = `FIR-2026-${suffix}`;
      const today = '2026-12-29';

      const newCrime: CrimeRecord = {
        id: nextCrimeId,
        caseId,
        title: cmp.title,
        category: cmp.category,
        severity: 'MEDIUM',
        status: 'OPEN',
        location: cmp.location,
        incidentDate: cmp.incidentDate,
        penalSection: 'Pending Review',
        suspectInfo: 'To be recorded during investigation',
        assignedOfficer: currentUser.fullName,
        description: cmp.description,
        createdAt: new Date().toISOString(),
      };

      const newFir: FirRecord = {
        id: nextFirId,
        firNumber,
        crimeRecordId: nextCrimeId,
        caseId,
        policeStation: 'Central Division Station',
        filedByName: cmp.submittedByName,
        officerInCharge: currentUser.fullName,
        filedDate: today,
        status: 'OPEN',
        summary: `Escalated from citizen complaint ${cmp.complaintId}. ${cmp.description}`,
      };

      return {
        crimes: [newCrime, ...prev.crimes],
        firs: [newFir, ...prev.firs],
        complaints: prev.complaints.map((c) =>
          c.id === id
            ? {
                ...c,
                status: 'CONVERTED_TO_FIR',
                linkedFirNumber: firNumber,
                adminRemarks: `Converted to official ${firNumber} / ${caseId}`,
              }
            : c
        ),
        auditLogs: addAudit(
          prev.auditLogs,
          'CONVERT_TO_FIR',
          'Complaint',
          cmp.complaintId,
          `Escalated to ${firNumber} (${caseId})`
        ),
      };
    });
  }

  function handleResetSampleData() {
    const resetState: PersistedState = {
      crimes: INITIAL_CRIMES,
      firs: INITIAL_FIRS,
      complaints: INITIAL_COMPLAINTS,
      auditLogs: INITIAL_AUDIT_LOGS,
    };
    setState(resetState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(resetState));
  }

  function navigateTo(nextView: WorkspaceView) {
    setView(nextView);
    setSidebarOpen(false);
  }

  const isForbidden = !isAdmin && ADMIN_ONLY_VIEWS.has(view);

  const openCrimesCount = state.crimes.filter((c) => c.status === 'OPEN').length;
  const pendingComplaintsCount = state.complaints.filter(
    (c) => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW'
  ).length;
  const myComplaintsCount = state.complaints.filter(
    (c) => c.submittedByEmail === currentUser.email
  ).length;

  const portalNav: Array<{ id: WorkspaceView; label: string; icon: typeof LayoutDashboard; adminOnly?: boolean }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'crimes', label: 'Crime Records', icon: Shield, adminOnly: true },
    { id: 'firs', label: 'FIR Registry', icon: FileText, adminOnly: true },
    { id: 'complaints', label: isAdmin ? 'Complaints' : 'My Complaints', icon: MessageSquareWarning },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'audit', label: 'Audit Logs', icon: History, adminOnly: true },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <button
          type="button"
          onClick={() => navigateTo('overview')}
          className="text-left text-sm font-semibold tracking-tight text-white whitespace-nowrap cursor-pointer"
        >
          CRMS Portal
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div>
          <div className="px-3 pb-2 text-xs font-medium text-slate-400">Navigation</div>
          <ul className="space-y-0.5">
            {portalNav.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </span>
                    {item.adminOnly && !isAdmin && (
                      <span className="font-mono text-[10px] text-slate-500">403</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <div className="border-t border-slate-800 p-4 space-y-3">
        <div>
          <div className="mb-1.5 text-xs font-medium text-slate-400">Active Role (RBAC)</div>
          <div className="grid grid-cols-2 gap-1 rounded-md bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => setRoleKey('admin')}
              className={`rounded px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                roleKey === 'admin' ? 'bg-blue-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => setRoleKey('citizen')}
              className={`rounded px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                roleKey === 'citizen' ? 'bg-blue-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Citizen
            </button>
          </div>
        </div>

        <div className="text-xs">
          <div className="truncate font-medium text-slate-100">{currentUser.fullName}</div>
          <div className="truncate font-mono text-[11px] text-slate-400">
            {currentUser.email} · {currentUser.role}
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetSampleData}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Sample Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 lg:fixed lg:inset-y-0 lg:flex lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 max-w-[85vw] flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden truncate text-slate-500 sm:inline">Crime Records System</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="truncate font-semibold text-slate-900">{VIEW_LABELS[view]}</span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
          {isForbidden ? (
            <div className="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white p-8 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <h1 className="mt-4 text-lg font-semibold text-slate-900">403 Access Denied</h1>
              <p className="mt-2 text-sm text-slate-600">
                Signed in as <span className="font-mono text-xs text-slate-800">{currentUser.role}</span>. Spring Security restricts <span className="font-mono text-xs text-slate-800">/admin/**</span> routes exclusively to <span className="font-mono text-xs text-slate-800">ROLE_ADMIN</span>.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo('complaints')}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Open My Complaints
                </button>
                <button
                  type="button"
                  onClick={() => setRoleKey('admin')}
                  className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer"
                >
                  Switch to Admin Role
                </button>
              </div>
            </div>
          ) : view === 'overview' ? (
            <div className="space-y-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                    Crime Records Management System
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Built strictly with Spring Boot 3, MySQL 8, Hibernate ORM, Spring Security 6, and Thymeleaf.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Total Crime Records</div>
                  <div className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {state.crimes.length}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Open Investigations</div>
                  <div className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {openCrimesCount}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Registered FIRs</div>
                  <div className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {state.firs.length}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">
                    {isAdmin ? 'Pending Complaints' : 'My Complaints'}
                  </div>
                  <div className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {isAdmin ? pendingComplaintsCount : myComplaintsCount}
                  </div>
                </div>
              </div>

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">Recent Crime Records</h2>
                  <button
                    type="button"
                    onClick={() => navigateTo(isAdmin ? 'crimes' : 'search')}
                    className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                  >
                    {isAdmin ? 'Manage all records' : 'Search records'}
                  </button>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                        <th className="px-4 py-3">Case ID</th>
                        <th className="px-4 py-3">Incident Title</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Assigned Officer</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {state.crimes.slice(0, 5).map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                            {c.caseId}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900">{c.title}</td>
                          <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{c.category}</td>
                          <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{c.assignedOfficer}</td>
                          <td className={`px-4 py-3 text-xs whitespace-nowrap ${getStatusTextClass(c.status)}`}>
                            {formatEnumLabel(c.status)}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {c.incidentDate}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          ) : view === 'crimes' ? (
            <CrimeRecordsView
              crimes={state.crimes}
              firs={state.firs}
              onCreate={handleCreateCrime}
              onUpdate={handleUpdateCrime}
              onDelete={handleDeleteCrime}
            />
          ) : view === 'firs' ? (
            <FirRegistryView
              firs={state.firs}
              crimes={state.crimes}
              onCreate={handleCreateFir}
              onDelete={handleDeleteFir}
            />
          ) : view === 'complaints' ? (
            <ComplaintsView
              currentUser={currentUser}
              complaints={state.complaints}
              onSubmitComplaint={handleSubmitComplaint}
              onUpdateStatus={handleUpdateComplaintStatus}
              onConvertToFir={handleConvertComplaintToFir}
            />
          ) : view === 'search' ? (
            <SearchView crimes={state.crimes} firs={state.firs} />
          ) : (
            <AuditLogsView logs={state.auditLogs} />
          )}
        </main>
      </div>
    </div>
  );
}
