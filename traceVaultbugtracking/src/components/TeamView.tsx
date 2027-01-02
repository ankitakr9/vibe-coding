import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { api } from '../api';
import { ROLE_LABELS, type BugRecord, type UserRecord, type UserRole } from '../types';

interface TeamViewProps {
  users: UserRecord[];
  bugs: BugRecord[];
  currentUser: UserRecord;
  onRefresh: () => Promise<void>;
}

export function TeamView({ users, bugs, currentUser, onRefresh }: TeamViewProps) {
  const isAdmin = currentUser.role === 'ROLE_ADMIN';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('Software Engineer');
  const [role, setRole] = useState<UserRole>('ROLE_DEVELOPER');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.createUser({ fullName, email, title, role, password });
      setFullName('');
      setEmail('');
      setPassword('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add team member.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(userId: number, nextRole: UserRole) {
    setError('');
    try {
      await api.updateUser(userId, { role: nextRole });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update role.');
    }
  }

  async function handleToggleActive(user: UserRecord) {
    setError('');
    try {
      await api.updateUser(user.id, { active: !user.active });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update account status.');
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
          <h2 className="text-base font-semibold text-slate-900">Provision Team Account</h2>
          <form onSubmit={handleAddUser} className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-2">
              <label htmlFor="user-name" className="block text-xs font-medium text-slate-600">
                Full Name
              </label>
              <input
                id="user-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Sam Patel"
                className="mt-1 w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="user-email" className="block text-xs font-medium text-slate-600">
                Email
              </label>
              <input
                id="user-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sam@tracevault.dev"
                className="mt-1 w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="user-title" className="block text-xs font-medium text-slate-600">
                Title
              </label>
              <input
                id="user-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="user-role" className="block text-xs font-medium text-slate-600">
                Role
              </label>
              <select
                id="user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="mt-1 w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-700 focus:outline-none"
              >
                <option value="ROLE_DEVELOPER">Developer</option>
                <option value="ROLE_REPORTER">Reporter</option>
                <option value="ROLE_ADMIN">Admin</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="user-pass" className="block text-xs font-medium text-slate-600">
                Temp Password
              </label>
              <input
                id="user-pass"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 chars"
                className="mt-1 w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div className="md:col-span-1">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-9 px-3 inline-flex items-center justify-center gap-1 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md cursor-pointer"
                aria-label="Add user"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>
      ) : (
        <div className="px-4 py-3 text-sm text-slate-600 bg-white border border-slate-200 rounded-lg">
          Role assignments and account provisioning are restricted to Administrators.
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3">Name</th>
                <th className="py-3 px-3">Title</th>
                <th className="py-3 px-3">Authority Role</th>
                <th className="py-3 px-3 text-right">Assigned Open</th>
                <th className="py-3 px-3 text-right">Reported</th>
                <th className="py-3 pl-3 pr-5 text-right">Account</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {users.map((user) => {
                const assignedOpen = bugs.filter(
                  (b) => b.assigneeId === user.id && b.status !== 'CLOSED' && b.status !== 'RESOLVED'
                ).length;
                const reportedCount = bugs.filter((b) => b.reporterId === user.id).length;

                return (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 pl-5 pr-3">
                      <p className="font-medium text-slate-900">{user.fullName}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-600">{user.title}</td>
                    <td className="py-3.5 px-3">
                      {isAdmin ? (
                        <select
                          aria-label={`Role for ${user.fullName}`}
                          value={user.role}
                          onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                          className="h-8 px-2 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:border-blue-700 focus:outline-none"
                        >
                          <option value="ROLE_ADMIN">Admin</option>
                          <option value="ROLE_DEVELOPER">Developer</option>
                          <option value="ROLE_REPORTER">Reporter</option>
                        </select>
                      ) : (
                        <span className="text-xs text-slate-700">{ROLE_LABELS[user.role]}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {assignedOpen}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {reportedCount}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      {isAdmin && user.id !== currentUser.id ? (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(user)}
                          className={`text-xs font-medium cursor-pointer ${user.active ? 'text-emerald-700 hover:text-rose-700' : 'text-slate-500 hover:text-emerald-700'}`}
                        >
                          {user.active ? 'Active' : 'Disabled'}
                        </button>
                      ) : (
                        <span className={`text-xs font-medium ${user.active ? 'text-emerald-700' : 'text-slate-400'}`}>
                          {user.active ? 'Active' : 'Disabled'}
                        </span>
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
