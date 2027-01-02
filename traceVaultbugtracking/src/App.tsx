import { useCallback, useEffect, useState } from 'react';
import {
  Bug,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  SquareKanban,
  Users,
  X,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api';
import { AuthScreen } from './components/AuthScreen';
import { BoardView } from './components/BoardView';
import { BugDetailModal } from './components/BugDetailModal';
import { IssuesView } from './components/IssuesView';
import { LogBugModal } from './components/LogBugModal';
import { OverviewView } from './components/OverviewView';
import { ProjectsView } from './components/ProjectsView';
import { TeamView } from './components/TeamView';
import {
  ROLE_LABELS,
  type BugRecord,
  type BugStatus,
  type DashboardSummary,
  type ProjectRecord,
  type UserRecord,
  type WorkspaceTab,
} from './types';

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'issues', label: 'Issues', icon: Bug },
  { id: 'board', label: 'Board', icon: SquareKanban },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'team', label: 'Team', icon: Users },
];

const TAB_TITLES: Record<WorkspaceTab, string> = {
  overview: 'Overview',
  issues: 'Issues',
  board: 'Workflow Board',
  projects: 'Projects',
  team: 'Team & Roles',
  source: 'Spring Boot Source',
};

const EMPTY_SUMMARY: DashboardSummary = {
  totalBugs: 0,
  openCount: 0,
  inProgressCount: 0,
  inReviewCount: 0,
  resolvedCount: 0,
  closedCount: 0,
  criticalCount: 0,
  unassignedCount: 0,
  activeProjects: 0,
  developerCount: 0,
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [summary, setSummary] = useState<DashboardSummary>(EMPTY_SUMMARY);
  const [allBugs, setAllBugs] = useState<BugRecord[]>([]);
  const [filteredBugs, setFilteredBugs] = useState<BugRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [issuesLoading, setIssuesLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  const [selectedBugId, setSelectedBugId] = useState<number | null>(null);
  const [logBugOpen, setLogBugOpen] = useState(false);
  const [notice, setNotice] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  const showNotice = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    setNotice({ text, tone });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const loadWorkspace = useCallback(async () => {
    const [dashRes, bugsRes, projRes, usersRes] = await Promise.all([
      api.getDashboard(),
      api.listBugs(),
      api.listProjects(),
      api.listUsers(),
    ]);
    setSummary(dashRes.summary);
    setAllBugs(bugsRes.bugs);
    setProjects(projRes.projects);
    setUsers(usersRes.users);
  }, []);

  const loadFilteredBugs = useCallback(async () => {
    if (!currentUser) return;
    setIssuesLoading(true);
    try {
      const res = await api.listBugs({
        q: searchQuery,
        status: statusFilter,
        priority: priorityFilter,
        projectId: projectFilter,
        assigneeId: assigneeFilter,
      });
      setFilteredBugs(res.bugs);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Unable to search bugs.', 'error');
    } finally {
      setIssuesLoading(false);
    }
  }, [currentUser, searchQuery, statusFilter, priorityFilter, projectFilter, assigneeFilter, showNotice]);

  useEffect(() => {
    const existing = getStoredToken();
    if (!existing) {
      setAuthReady(true);
      return;
    }
    api
      .me()
      .then((res) => {
        setCurrentUser(res.user);
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => {
        setAuthReady(true);
      });
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    loadWorkspace().catch((err) => {
      showNotice(err instanceof Error ? err.message : 'Unable to load workspace.', 'error');
    });
  }, [currentUser, loadWorkspace, showNotice]);

  useEffect(() => {
    if (!currentUser) return;
    const timer = window.setTimeout(() => {
      void loadFilteredBugs();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [currentUser, loadFilteredBugs]);

  async function handleAuthenticated(token: string, user: UserRecord) {
    setStoredToken(token);
    setCurrentUser(user);
    setActiveTab('overview');
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // Clear local session regardless of network outcome.
    }
    setStoredToken(null);
    setCurrentUser(null);
    setSelectedBugId(null);
    setLogBugOpen(false);
    setAllBugs([]);
    setFilteredBugs([]);
    setProjects([]);
    setUsers([]);
  }

  async function refreshAll() {
    await Promise.all([loadWorkspace(), loadFilteredBugs()]);
  }

  async function handleQuickStatusChange(bugId: number, status: BugStatus) {
    try {
      await api.updateBug(bugId, { status });
      await refreshAll();
      showNotice('Bug status updated.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not update status.', 'error');
    }
  }

  async function handleQuickAssignChange(bugId: number, assigneeId: number | null) {
    try {
      await api.updateBug(bugId, { assigneeId });
      await refreshAll();
      showNotice('Assignee updated.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not assign developer.', 'error');
    }
  }

  function handleBugCreated(bug: BugRecord) {
    setLogBugOpen(false);
    setSelectedBugId(bug.id);
    showNotice(`Logged ${bug.bugKey}.`);
    void refreshAll();
  }

  function handleBugUpdated() {
    void refreshAll();
  }

  function handleBugDeleted(bugId: number) {
    setSelectedBugId(null);
    setAllBugs((prev) => prev.filter((b) => b.id !== bugId));
    setFilteredBugs((prev) => prev.filter((b) => b.id !== bugId));
    showNotice('Bug deleted.');
    void refreshAll();
  }

  function clearFilters() {
    setSearchQuery('');
    setStatusFilter('');
    setPriorityFilter('');
    setProjectFilter('');
    setAssigneeFilter('');
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const selectedBug = selectedBugId !== null
    ? allBugs.find((b) => b.id === selectedBugId) ?? filteredBugs.find((b) => b.id === selectedBugId) ?? null
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-60 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('overview');
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5 text-blue-700" strokeWidth={2} />
              <span>TraceVault</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-0.5" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-md text-sm flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 text-blue-800 font-medium'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                  {item.id === 'issues' && (
                    <span className="ml-auto font-mono text-xs tabular-nums text-slate-400">
                      {summary.totalBugs}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">{currentUser.fullName}</p>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {ROLE_LABELS[currentUser.role]} · {currentUser.title}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 w-full h-9 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-5 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">Workspace</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-semibold text-slate-900 truncate whitespace-nowrap">
                {TAB_TITLES[activeTab]}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLogBugOpen(true)}
            className="h-9 px-4 inline-flex items-center gap-1.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Log Bug</span>
          </button>
        </header>

        <main className="flex-1 px-5 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {notice && (
            <div
              role="status"
              className={`mb-4 px-4 py-2.5 text-sm rounded-md border flex items-center justify-between gap-4 ${
                notice.tone === 'error'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewView
              summary={summary}
              bugs={allBugs}
              projects={projects}
              users={users}
              currentUser={currentUser}
              onSelectBug={(bug) => setSelectedBugId(bug.id)}
              onJumpToStatus={(status) => {
                clearFilters();
                setStatusFilter(status);
                setActiveTab('issues');
              }}
              onOpenIssues={() => setActiveTab('issues')}
            />
          )}

          {activeTab === 'issues' && (
            <IssuesView
              bugs={filteredBugs}
              projects={projects}
              users={users}
              currentUser={currentUser}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              priorityFilter={priorityFilter}
              projectFilter={projectFilter}
              assigneeFilter={assigneeFilter}
              loading={issuesLoading}
              onSearchChange={setSearchQuery}
              onStatusFilterChange={setStatusFilter}
              onPriorityFilterChange={setPriorityFilter}
              onProjectFilterChange={setProjectFilter}
              onAssigneeFilterChange={setAssigneeFilter}
              onClearFilters={clearFilters}
              onSelectBug={(bug) => setSelectedBugId(bug.id)}
              onQuickStatusChange={handleQuickStatusChange}
              onQuickAssignChange={handleQuickAssignChange}
              onOpenLogBug={() => setLogBugOpen(true)}
            />
          )}

          {activeTab === 'board' && (
            <BoardView
              bugs={allBugs}
              projects={projects}
              users={users}
              currentUser={currentUser}
              onSelectBug={(bug) => setSelectedBugId(bug.id)}
              onMoveStatus={handleQuickStatusChange}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsView
              projects={projects}
              bugs={allBugs}
              users={users}
              currentUser={currentUser}
              onRefresh={refreshAll}
              onFilterProject={(projId) => {
                clearFilters();
                setProjectFilter(projId);
                setActiveTab('issues');
              }}
            />
          )}

          {activeTab === 'team' && (
            <TeamView
              users={users}
              bugs={allBugs}
              currentUser={currentUser}
              onRefresh={refreshAll}
            />
          )}
        </main>
      </div>

      {logBugOpen && (
        <LogBugModal
          projects={projects}
          users={users}
          onClose={() => setLogBugOpen(false)}
          onCreated={handleBugCreated}
        />
      )}

      {selectedBug && (
        <BugDetailModal
          bug={selectedBug}
          projects={projects}
          users={users}
          currentUser={currentUser}
          onClose={() => setSelectedBugId(null)}
          onUpdated={handleBugUpdated}
          onDeleted={handleBugDeleted}
        />
      )}
    </div>
  );
}
