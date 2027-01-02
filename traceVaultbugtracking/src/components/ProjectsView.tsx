import React, { useState } from 'react';
import { Archive, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../api';
import type { BugRecord, ProjectRecord, UserRecord } from '../types';

interface ProjectsViewProps {
  projects: ProjectRecord[];
  bugs: BugRecord[];
  users: UserRecord[];
  currentUser: UserRecord;
  onRefresh: () => Promise<void>;
  onFilterProject: (projectId: string) => void;
}

export function ProjectsView({
  projects,
  bugs,
  users,
  currentUser,
  onRefresh,
  onFilterProject,
}: ProjectsViewProps) {
  const isAdmin = currentUser.role === 'ROLE_ADMIN';
  const leads = users.filter(
    (u) => u.active && (u.role === 'ROLE_ADMIN' || u.role === 'ROLE_DEVELOPER')
  );

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [leadId, setLeadId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.createProject({
        code,
        name,
        description,
        leadId: leadId ? Number(leadId) : null,
      });
      setCode('');
      setName('');
      setDescription('');
      setLeadId('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create project.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleArchive(project: ProjectRecord) {
    setError('');
    try {
      await api.updateProject(project.id, {
        status: project.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE',
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update project.');
    }
  }

  async function handleDelete(projectId: number) {
    setError('');
    try {
      await api.deleteProject(projectId);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete project.');
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="px-4 py-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-md">
          {error}
        </div>
      )}

      {isAdmin ? (
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="text-base font-semibold text-slate-900">Add Project</h2>
          <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-2">
              <label htmlFor="proj-code" className="block text-xs font-medium text-slate-600">
                Project Key
              </label>
              <input
                id="proj-code"
                type="text"
                required
                maxLength={10}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="BILL"
                className="mt-1 w-full h-9 px-3 text-sm font-mono uppercase bg-white border border-slate-300 rounded-md focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="proj-name" className="block text-xs font-medium text-slate-600">
                Project Name
              </label>
              <input
                id="proj-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Billing Service"
                className="mt-1 w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="proj-desc" className="block text-xs font-medium text-slate-600">
                Description
              </label>
              <input
                id="proj-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Scope and repository summary"
                className="mt-1 w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="proj-lead" className="block text-xs font-medium text-slate-600">
                Project Lead
              </label>
              <select
                id="proj-lead"
                value={leadId}
                onChange={(e) => setLeadId(e.target.value)}
                className="mt-1 w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-700 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {leads.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-9 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Create</span>
              </button>
            </div>
          </form>
        </section>
      ) : (
        <div className="px-4 py-3 text-sm text-slate-600 bg-white border border-slate-200 rounded-lg">
          Project creation, archiving, and deletion are restricted to Administrators (<span className="font-mono text-xs">ROLE_ADMIN</span>).
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3 whitespace-nowrap">Key</th>
                <th className="py-3 px-3 min-w-[220px]">Project</th>
                <th className="py-3 px-3 whitespace-nowrap">Lead</th>
                <th className="py-3 px-3 whitespace-nowrap">Status</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Open Bugs</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Total Bugs</th>
                <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {projects.map((project) => {
                const lead = users.find((u) => u.id === project.leadId);
                const projectBugs = bugs.filter((b) => b.projectId === project.id);
                const openBugs = projectBugs.filter((b) => b.status !== 'CLOSED' && b.status !== 'RESOLVED').length;

                return (
                  <tr key={project.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {project.code}
                    </td>
                    <td className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => onFilterProject(String(project.id))}
                        className="font-medium text-blue-700 hover:underline text-left cursor-pointer"
                      >
                        {project.name}
                      </button>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{project.description}</p>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                      {lead?.fullName ?? 'Unassigned'}
                    </td>
                    <td className={`py-3.5 px-3 text-xs font-medium whitespace-nowrap ${project.status === 'ACTIVE' ? 'text-emerald-700' : 'text-slate-500'}`}>
                      {project.status === 'ACTIVE' ? 'Active' : 'Archived'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {openBugs}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {projectBugs.length}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      {isAdmin ? (
                        confirmDeleteId === project.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(project.id)}
                              className="text-xs font-medium text-rose-700 hover:text-rose-800 cursor-pointer"
                            >
                              Confirm
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleToggleArchive(project)}
                              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {project.status === 'ACTIVE' ? (
                                <>
                                  <Archive className="w-3.5 h-3.5" />
                                  <span>Archive</span>
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Restore</span>
                                </>
                              )}
                            </button>
                            {projectBugs.length === 0 && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(project.id)}
                                className="text-xs font-medium text-rose-700 hover:text-rose-800 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => onFilterProject(String(project.id))}
                          className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                        >
                          View Issues
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
