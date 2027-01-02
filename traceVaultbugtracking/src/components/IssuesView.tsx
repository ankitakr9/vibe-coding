import { Search, Plus, X } from 'lucide-react';
import {
  getPriorityMeta,
  getStatusMeta,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  type BugRecord,
  type BugStatus,
  type ProjectRecord,
  type UserRecord,
} from '../types';

interface IssuesViewProps {
  bugs: BugRecord[];
  projects: ProjectRecord[];
  users: UserRecord[];
  currentUser: UserRecord;
  searchQuery: string;
  statusFilter: string;
  priorityFilter: string;
  projectFilter: string;
  assigneeFilter: string;
  loading: boolean;
  onSearchChange: (v: string) => void;
  onStatusFilterChange: (v: string) => void;
  onPriorityFilterChange: (v: string) => void;
  onProjectFilterChange: (v: string) => void;
  onAssigneeFilterChange: (v: string) => void;
  onClearFilters: () => void;
  onSelectBug: (bug: BugRecord) => void;
  onQuickStatusChange: (bugId: number, status: BugStatus) => void;
  onQuickAssignChange: (bugId: number, assigneeId: number | null) => void;
  onOpenLogBug: () => void;
}

export function IssuesView({
  bugs,
  projects,
  users,
  currentUser,
  searchQuery,
  statusFilter,
  priorityFilter,
  projectFilter,
  assigneeFilter,
  loading,
  onSearchChange,
  onStatusFilterChange,
  onPriorityFilterChange,
  onProjectFilterChange,
  onAssigneeFilterChange,
  onClearFilters,
  onSelectBug,
  onQuickStatusChange,
  onQuickAssignChange,
  onOpenLogBug,
}: IssuesViewProps) {
  const canTriage = currentUser.role === 'ROLE_ADMIN' || currentUser.role === 'ROLE_DEVELOPER';
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const developers = users.filter(
    (u) => u.active && (u.role === 'ROLE_DEVELOPER' || u.role === 'ROLE_ADMIN')
  );
  const hasFilters = Boolean(searchQuery || statusFilter || priorityFilter || projectFilter || assigneeFilter);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-col xl:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by Bug ID (e.g. CORE-101 or 101), title, or description"
              aria-label="Search bugs"
              className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              aria-label="Filter by status"
              className="h-9 px-3 text-sm bg-white border border-slate-200 rounded-md text-slate-700 focus:border-blue-700 focus:outline-none"
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => onPriorityFilterChange(e.target.value)}
              aria-label="Filter by priority"
              className="h-9 px-3 text-sm bg-white border border-slate-200 rounded-md text-slate-700 focus:border-blue-700 focus:outline-none"
            >
              <option value="">All Priorities</option>
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={projectFilter}
              onChange={(e) => onProjectFilterChange(e.target.value)}
              aria-label="Filter by project"
              className="h-9 px-3 text-sm bg-white border border-slate-200 rounded-md text-slate-700 focus:border-blue-700 focus:outline-none"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>

            <select
              value={assigneeFilter}
              onChange={(e) => onAssigneeFilterChange(e.target.value)}
              aria-label="Filter by assignee"
              className="h-9 px-3 text-sm bg-white border border-slate-200 rounded-md text-slate-700 focus:border-blue-700 focus:outline-none"
            >
              <option value="">All Assignees</option>
              <option value="unassigned">Unassigned</option>
              {developers.map((dev) => (
                <option key={dev.id} value={String(dev.id)}>
                  {dev.fullName}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="h-9 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3 whitespace-nowrap">Bug ID</th>
                <th className="py-3 px-3 min-w-[260px]">Title</th>
                <th className="py-3 px-3 whitespace-nowrap">Project</th>
                <th className="py-3 px-3 whitespace-nowrap">Priority</th>
                <th className="py-3 px-3 whitespace-nowrap">Status</th>
                <th className="py-3 px-3 whitespace-nowrap">Assignee</th>
                <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="h-12">
                    <td className="pl-5 pr-3" colSpan={7}>
                      <div className="h-4 bg-slate-100 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : bugs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 px-6 text-center">
                    <p className="text-sm font-medium text-slate-900">
                      {hasFilters ? 'No matching bugs found' : 'No bugs logged yet'}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {hasFilters
                        ? 'Try clearing filters or searching with another Bug ID or keyword.'
                        : 'Log your first software defect to begin tracking triage and resolution.'}
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-3">
                      {hasFilters && (
                        <button
                          type="button"
                          onClick={onClearFilters}
                          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                        >
                          Clear Filters
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onOpenLogBug}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Log Bug</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                bugs.map((bug) => {
                  const proj = projectMap.get(bug.projectId);
                  const priorityMeta = getPriorityMeta(bug.priority);
                  const statusMeta = getStatusMeta(bug.status);
                  const assignee = users.find((u) => u.id === bug.assigneeId);

                  return (
                    <tr
                      key={bug.id}
                      onClick={() => onSelectBug(bug)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-5 pr-3 font-mono text-xs font-medium text-blue-700 tabular-nums whitespace-nowrap">
                        {bug.bugKey}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-slate-900 line-clamp-1">{bug.title}</p>
                        {bug.comments.length > 0 && (
                          <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                            {bug.comments.length} {bug.comments.length === 1 ? 'comment' : 'comments'}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {proj?.name ?? '—'}
                      </td>
                      <td className={`py-3 px-3 text-xs font-medium whitespace-nowrap ${priorityMeta.colorClass}`}>
                        {priorityMeta.label}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {canTriage ? (
                          <select
                            aria-label={`Change status for ${bug.bugKey}`}
                            value={bug.status}
                            onChange={(e) => onQuickStatusChange(bug.id, e.target.value as BugStatus)}
                            className={`h-8 px-2 text-xs font-medium bg-transparent border border-slate-200 hover:border-slate-300 rounded-md focus:bg-white focus:border-blue-700 focus:outline-none ${statusMeta.colorClass}`}
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value} className="text-slate-900">
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className={`text-xs font-medium ${statusMeta.colorClass}`}>{statusMeta.label}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {canTriage ? (
                          <select
                            aria-label={`Assign developer to ${bug.bugKey}`}
                            value={bug.assigneeId ?? ''}
                            onChange={(e) =>
                              onQuickAssignChange(bug.id, e.target.value ? Number(e.target.value) : null)
                            }
                            className="h-8 px-2 text-xs bg-transparent border border-slate-200 hover:border-slate-300 rounded-md text-slate-700 focus:bg-white focus:border-blue-700 focus:outline-none"
                          >
                            <option value="">Unassigned</option>
                            {developers.map((dev) => (
                              <option key={dev.id} value={dev.id}>
                                {dev.fullName}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs text-slate-600">{assignee?.fullName ?? 'Unassigned'}</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {new Date(bug.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-500 flex items-center justify-between">
          <span className="tabular-nums">Showing {bugs.length} {bugs.length === 1 ? 'issue' : 'issues'}</span>
          {!canTriage && <span>Read-only status &amp; assignment (Reporter role)</span>}
        </div>
      </div>
    </div>
  );
}
