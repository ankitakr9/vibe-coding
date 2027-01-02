import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { api } from '../api';
import {
  getPriorityMeta,
  getStatusMeta,
  PRIORITY_OPTIONS,
  ROLE_LABELS,
  STATUS_OPTIONS,
  type BugPriority,
  type BugRecord,
  type BugStatus,
  type ProjectRecord,
  type UserRecord,
} from '../types';

interface BugDetailModalProps {
  bug: BugRecord;
  projects: ProjectRecord[];
  users: UserRecord[];
  currentUser: UserRecord;
  onClose: () => void;
  onUpdated: (bug: BugRecord) => void;
  onDeleted: (bugId: number) => void;
}

export function BugDetailModal({
  bug,
  projects,
  users,
  currentUser,
  onClose,
  onUpdated,
  onDeleted,
}: BugDetailModalProps) {
  const [commentText, setCommentText] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const canTriage = currentUser.role === 'ROLE_ADMIN' || currentUser.role === 'ROLE_DEVELOPER';
  const isAdmin = currentUser.role === 'ROLE_ADMIN';
  const project = projects.find((p) => p.id === bug.projectId);
  const reporter = users.find((u) => u.id === bug.reporterId);
  const developers = users.filter(
    (u) => u.active && (u.role === 'ROLE_DEVELOPER' || u.role === 'ROLE_ADMIN')
  );

  const statusMeta = getStatusMeta(bug.status);
  const priorityMeta = getPriorityMeta(bug.priority);

  async function patchBug(changes: { status?: BugStatus; priority?: BugPriority; assigneeId?: number | null }) {
    setError('');
    setSaving(true);
    try {
      const { bug: updated } = await api.updateBug(bug.id, changes);
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setError('');
    setSaving(true);
    try {
      const { bug: updated } = await api.addComment(bug.id, commentText.trim());
      setCommentText('');
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setError('');
    setSaving(true);
    try {
      await api.deleteBug(bug.id);
      onDeleted(bug.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete bug.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl bg-white border-l border-slate-200 h-full flex flex-col"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 text-sm">
            <span className="font-mono font-semibold text-slate-900 tabular-nums">{bug.bugKey}</span>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <span className="text-slate-600 truncate">{project?.name ?? 'Project'}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className={`font-medium whitespace-nowrap ${statusMeta.colorClass}`}>{statusMeta.label}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close issue detail"
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {error && (
            <div role="alert" className="px-4 py-2.5 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-md">
              {error}
            </div>
          )}

          {confirmDelete && (
            <div className="px-4 py-3 bg-rose-50 border border-rose-200 rounded-md flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-rose-900">Permanently delete {bug.bugKey} and its audit history?</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleDelete}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-md cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          )}

          <div>
            <h2 className="text-xl font-semibold text-slate-900 leading-snug">{bug.title}</h2>
            <p className="mt-2 text-xs text-slate-500 tabular-nums">
              Reported by {reporter?.fullName ?? 'Unknown'} · Environment: {bug.environment} · Updated{' '}
              {new Date(bug.updatedAt).toLocaleString()}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-slate-200">
            <div>
              <label htmlFor="detail-status" className="block text-xs font-medium text-slate-500">
                Status
              </label>
              <select
                id="detail-status"
                disabled={!canTriage || saving}
                value={bug.status}
                onChange={(e) => patchBug({ status: e.target.value as BugStatus })}
                className="mt-1.5 w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 disabled:bg-slate-50 disabled:text-slate-600 focus:border-blue-700 focus:outline-none"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="detail-assignee" className="block text-xs font-medium text-slate-500">
                Assignee
              </label>
              <select
                id="detail-assignee"
                disabled={!canTriage || saving}
                value={bug.assigneeId ?? ''}
                onChange={(e) => patchBug({ assigneeId: e.target.value ? Number(e.target.value) : null })}
                className="mt-1.5 w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 disabled:bg-slate-50 disabled:text-slate-600 focus:border-blue-700 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {developers.map((dev) => (
                  <option key={dev.id} value={dev.id}>
                    {dev.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="detail-priority" className="block text-xs font-medium text-slate-500">
                Priority
              </label>
              {canTriage || bug.reporterId === currentUser.id ? (
                <select
                  id="detail-priority"
                  disabled={saving}
                  value={bug.priority}
                  onChange={(e) => patchBug({ priority: e.target.value as BugPriority })}
                  className="mt-1.5 w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:outline-none"
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <p className={`mt-2.5 text-sm font-medium ${priorityMeta.colorClass}`}>{priorityMeta.label}</p>
              )}
            </div>
          </div>

          {!canTriage && (
            <p className="text-xs text-slate-500">
              Signed in as Reporter — status transitions and developer assignment require Developer or Admin access.
            </p>
          )}

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Description</h3>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{bug.description}</p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Steps to Reproduce</h3>
            <pre className="mt-2 p-4 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-md whitespace-pre-wrap leading-relaxed">
              {bug.stepsToReproduce}
            </pre>
          </div>

          <section className="pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Comments <span className="text-slate-400 font-normal font-mono tabular-nums">({bug.comments.length})</span>
            </h3>
            <div className="mt-3 space-y-3">
              {bug.comments.length === 0 ? (
                <p className="text-sm text-slate-500">No comments yet. Share reproduction findings or fix notes below.</p>
              ) : (
                bug.comments.map((comment) => (
                  <div key={comment.id} className="p-4 bg-slate-50 border border-slate-200 rounded-md">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        <strong className="font-medium text-slate-900">{comment.authorName}</strong>{' '}
                        · {ROLE_LABELS[comment.authorRole]}
                      </span>
                      <span className="tabular-nums">{new Date(comment.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{comment.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleCommentSubmit} className="mt-4 space-y-2.5">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write investigation notes or verification feedback..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:outline-none resize-y"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving || !commentText.trim()}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md cursor-pointer"
                >
                  Post Comment
                </button>
              </div>
            </form>
          </section>

          <section className="pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">Audit History</h3>
            <ul className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-md">
              {bug.history.map((entry) => (
                <li key={entry.id} className="px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-700">
                    <strong className="font-medium text-slate-900">{entry.actorName}</strong> · {entry.field}:{' '}
                    {entry.oldValue !== '-' ? `${entry.oldValue} → ${entry.newValue}` : entry.newValue}
                  </span>
                  <span className="text-slate-400 font-mono tabular-nums">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
