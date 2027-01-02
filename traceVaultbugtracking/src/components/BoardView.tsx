import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  getPriorityMeta,
  STATUS_OPTIONS,
  type BugRecord,
  type BugStatus,
  type ProjectRecord,
  type UserRecord,
} from '../types';

interface BoardViewProps {
  bugs: BugRecord[];
  projects: ProjectRecord[];
  users: UserRecord[];
  currentUser: UserRecord;
  onSelectBug: (bug: BugRecord) => void;
  onMoveStatus: (bugId: number, status: BugStatus) => void;
}

export function BoardView({
  bugs,
  projects,
  users,
  currentUser,
  onSelectBug,
  onMoveStatus,
}: BoardViewProps) {
  const canTriage = currentUser.role === 'ROLE_ADMIN' || currentUser.role === 'ROLE_DEVELOPER';
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  return (
    <div className="overflow-x-auto pb-4">
      <div className="grid grid-cols-5 gap-4 min-w-[1120px]">
        {STATUS_OPTIONS.map((column, colIdx) => {
          const items = bugs.filter((b) => b.status === column.value);
          return (
            <section
              key={column.value}
              className="bg-slate-100/80 border border-slate-200 rounded-lg p-3 flex flex-col min-h-[540px]"
            >
              <div className="px-1.5 pb-3 flex items-center justify-between gap-2">
                <h2 className={`text-sm font-semibold ${column.colorClass}`}>{column.label}</h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">{items.length}</span>
              </div>

              <div className="space-y-2.5 flex-1">
                {items.length === 0 ? (
                  <p className="px-2 py-8 text-xs text-slate-400 text-center">No issues</p>
                ) : (
                  items.map((bug) => {
                    const priorityMeta = getPriorityMeta(bug.priority);
                    const proj = projectMap.get(bug.projectId);
                    const assignee = bug.assigneeId ? userMap.get(bug.assigneeId) : undefined;
                    const prevStatus = colIdx > 0 ? STATUS_OPTIONS[colIdx - 1] : null;
                    const nextStatus = colIdx < STATUS_OPTIONS.length - 1 ? STATUS_OPTIONS[colIdx + 1] : null;

                    return (
                      <article
                        key={bug.id}
                        className="bg-white border border-slate-200 rounded-md p-3.5 hover:border-slate-300 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectBug(bug)}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono font-medium text-blue-700 tabular-nums">{bug.bugKey}</span>
                            <span className={`font-medium ${priorityMeta.colorClass}`}>{priorityMeta.label}</span>
                          </div>
                          <h3 className="mt-2 text-sm font-medium text-slate-900 leading-snug line-clamp-2">
                            {bug.title}
                          </h3>
                          <p className="mt-2 text-xs text-slate-500 truncate">
                            {proj?.code ?? 'PROJ'} · {assignee ? assignee.fullName : 'Unassigned'}
                          </p>
                        </button>

                        {canTriage && (
                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              disabled={!prevStatus}
                              onClick={() => prevStatus && onMoveStatus(bug.id, prevStatus.value)}
                              aria-label={`Move ${bug.bugKey} to ${prevStatus?.label ?? 'previous'}`}
                              className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-[11px] text-slate-400">Move</span>
                            <button
                              type="button"
                              disabled={!nextStatus}
                              onClick={() => nextStatus && onMoveStatus(bug.id, nextStatus.value)}
                              aria-label={`Move ${bug.bugKey} to ${nextStatus?.label ?? 'next'}`}
                              className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
