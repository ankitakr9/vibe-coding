import { ArrowRight } from 'lucide-react';
import {
  getPriorityMeta,
  getStatusMeta,
  STATUS_OPTIONS,
  type BugRecord,
  type BugStatus,
  type DashboardSummary,
  type ProjectRecord,
  type UserRecord,
} from '../types';

interface OverviewViewProps {
  summary: DashboardSummary;
  bugs: BugRecord[];
  projects: ProjectRecord[];
  users: UserRecord[];
  currentUser: UserRecord;
  onSelectBug: (bug: BugRecord) => void;
  onJumpToStatus: (status: BugStatus | '') => void;
  onOpenIssues: () => void;
}

export function OverviewView({
  summary,
  bugs,
  projects,
  users,
  currentUser,
  onSelectBug,
  onJumpToStatus,
  onOpenIssues,
}: OverviewViewProps) {
  const userMap = new Map(users.map((u) => [u.id, u]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const priorityQueue = bugs
    .filter((b) => b.status !== 'CLOSED' && b.status !== 'RESOLVED')
    .sort((a, b) => {
      const rank = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
      return rank[a.priority] - rank[b.priority] || b.updatedAt.localeCompare(a.updatedAt);
    })
    .slice(0, 6);

  const recentActivity = bugs
    .flatMap((bug) =>
      bug.history.map((entry) => ({
        ...entry,
        bug,
      }))
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 7);

  const myAssignedCount = bugs.filter(
    (b) => b.assigneeId === currentUser.id && b.status !== 'CLOSED' && b.status !== 'RESOLVED'
  ).length;

  const statusCounts: Record<BugStatus, number> = {
    OPEN: summary.openCount,
    IN_PROGRESS: summary.inProgressCount,
    IN_REVIEW: summary.inReviewCount,
    RESOLVED: summary.resolvedCount,
    CLOSED: summary.closedCount,
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Tracked Bugs</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">{summary.totalBugs}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.unassignedCount} unassigned
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Active Open</p>
          <p className="mt-2 text-3xl font-semibold text-sky-700 font-mono tabular-nums">{summary.openCount}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.inProgressCount} in progress
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Critical Unresolved</p>
          <p className="mt-2 text-3xl font-semibold text-rose-700 font-mono tabular-nums">{summary.criticalCount}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {myAssignedCount} assigned to you
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Active Projects</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">{summary.activeProjects}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.developerCount} engineers
          </p>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">Distribution by Status</h2>
          <button
            type="button"
            onClick={onOpenIssues}
            className="text-sm font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Ledger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-5 gap-4">
          {STATUS_OPTIONS.map((opt) => {
            const count = statusCounts[opt.value];
            const pct = summary.totalBugs > 0 ? Math.round((count / summary.totalBugs) * 100) : 0;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onJumpToStatus(opt.value)}
                className="text-left group cursor-pointer"
              >
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-700 group-hover:text-blue-700 transition-colors">
                    {opt.label}
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 font-medium">{count}</span>
                </div>
                <div className="mt-2 h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className={`h-full ${opt.barClass} transition-opacity group-hover:opacity-85`}
                    style={{ width: `${Math.max(pct, count > 0 ? 6 : 0)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">{pct}%</p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">Priority Queue</h2>
            <span className="text-xs text-slate-500 tabular-nums">Unresolved issues</span>
          </div>
          {priorityQueue.length === 0 ? (
            <p className="px-6 py-10 text-sm text-slate-500 text-center">No unresolved bugs remaining.</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {priorityQueue.map((bug) => {
                const statusMeta = getStatusMeta(bug.status);
                const priorityMeta = getPriorityMeta(bug.priority);
                const proj = projectMap.get(bug.projectId);
                const assignee = bug.assigneeId ? userMap.get(bug.assigneeId) : undefined;
                return (
                  <button
                    key={bug.id}
                    type="button"
                    onClick={() => onSelectBug(bug)}
                    className="w-full px-6 py-3.5 text-left hover:bg-slate-50 transition-colors cursor-pointer flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{bug.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono tabular-nums text-slate-700">{bug.bugKey}</span>
                        <span aria-hidden="true">·</span>
                        <span>{proj?.name ?? 'Project'}</span>
                        <span aria-hidden="true">·</span>
                        <span className={priorityMeta.colorClass}>{priorityMeta.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{assignee ? assignee.fullName : 'Unassigned'}</span>
                      </div>
                    </div>
                    <span className={`text-xs font-medium whitespace-nowrap shrink-0 mt-0.5 ${statusMeta.colorClass}`}>
                      {statusMeta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Recent Audit Activity</h2>
          </div>
          {recentActivity.length === 0 ? (
            <p className="px-6 py-10 text-sm text-slate-500 text-center">No recent updates recorded.</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {recentActivity.map((item) => (
                <button
                  key={`${item.bug.id}-${item.id}`}
                  type="button"
                  onClick={() => onSelectBug(item.bug)}
                  className="w-full px-6 py-3.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <p className="text-sm text-slate-800 leading-snug">
                    <span className="font-medium text-slate-900">{item.actorName}</span>{' '}
                    updated {item.field.toLowerCase()} on{' '}
                    <span className="font-mono text-xs text-blue-700">{item.bug.bugKey}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {item.oldValue !== '-' ? `${item.oldValue} → ${item.newValue}` : `Logged as ${item.newValue}`}
                    {' · '}
                    {formatShortDate(item.createdAt)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
