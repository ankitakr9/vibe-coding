import React, { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api';
import {
  PRIORITY_OPTIONS,
  type BugPriority,
  type BugRecord,
  type ProjectRecord,
  type UserRecord,
} from '../types';

interface LogBugModalProps {
  projects: ProjectRecord[];
  users: UserRecord[];
  onClose: () => void;
  onCreated: (bug: BugRecord) => void;
}

export function LogBugModal({ projects, users, onClose, onCreated }: LogBugModalProps) {
  const activeProjects = projects.filter((p) => p.status === 'ACTIVE');
  const developers = users.filter(
    (u) => u.active && (u.role === 'ROLE_DEVELOPER' || u.role === 'ROLE_ADMIN')
  );

  const [projectId, setProjectId] = useState<string>(activeProjects[0] ? String(activeProjects[0].id) : '');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<BugPriority>('MEDIUM');
  const [environment, setEnvironment] = useState('Staging · Java 17 / MySQL 8');
  const [assigneeId, setAssigneeId] = useState('');
  const [description, setDescription] = useState('');
  const [stepsToReproduce, setStepsToReproduce] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!projectId) {
      setError('Create an active project first before logging a bug.');
      return;
    }
    setSubmitting(true);
    try {
      const { bug } = await api.createBug({
        projectId: Number(projectId),
        title,
        description,
        stepsToReproduce,
        environment,
        priority,
        assigneeId: assigneeId ? Number(assigneeId) : null,
      });
      onCreated(bug);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create bug.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-bug-title"
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="log-bug-title" className="text-lg font-semibold text-slate-900">
            Log New Bug
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div role="alert" className="px-4 py-2.5 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-md">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bug-project" className="block text-sm font-medium text-slate-700">
                Project
              </label>
              <select
                id="bug-project"
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="mt-1.5 w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {activeProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bug-priority" className="block text-sm font-medium text-slate-700">
                Priority
              </label>
              <select
                id="bug-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as BugPriority)}
                className="mt-1.5 w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="bug-title-input" className="block text-sm font-medium text-slate-700">
              Summary Title
            </label>
            <input
              id="bug-title-input"
              type="text"
              required
              minLength={4}
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Concise description of the unexpected behavior"
              className="mt-1.5 w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bug-env" className="block text-sm font-medium text-slate-700">
                Environment
              </label>
              <input
                id="bug-env"
                type="text"
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                placeholder="Production / Chrome / Linux"
                className="mt-1.5 w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="bug-assignee" className="block text-sm font-medium text-slate-700">
                Assign Developer
              </label>
              <select
                id="bug-assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="mt-1.5 w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {developers.map((dev) => (
                  <option key={dev.id} value={dev.id}>
                    {dev.fullName} ({dev.title})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="bug-desc" className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="bug-desc"
              required
              minLength={4}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain expected vs. actual behavior and impact"
              className="mt-1.5 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:outline-none resize-y"
            />
          </div>

          <div>
            <label htmlFor="bug-steps" className="block text-sm font-medium text-slate-700">
              Steps to Reproduce
            </label>
            <textarea
              id="bug-steps"
              rows={3}
              value={stepsToReproduce}
              onChange={(e) => setStepsToReproduce(e.target.value)}
              placeholder="1. Open page&#10;2. Submit payload&#10;3. Observe error"
              className="mt-1.5 w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:outline-none resize-y"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Submit Bug'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
