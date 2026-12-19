import React, {useState} from 'react';
import {ShieldCheck, UserPlus} from 'lucide-react';
import {AuditEntry, PreviewUser, UserRole} from '../types';

interface AdminViewProps {
  currentUser: PreviewUser;
  users: PreviewUser[];
  auditLogs: AuditEntry[];
  onCreateUser: (payload: {fullName: string; email: string; password: string; role: UserRole}) => string | null;
  onToggleUser: (userId: number) => string | null;
  onChangeRole: (userId: number, role: UserRole) => string | null;
}

export const AdminView: React.FC<AdminViewProps> = ({
  currentUser,
  users,
  auditLogs,
  onCreateUser,
  onToggleUser,
  onChangeRole,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('USER');
  const [feedback, setFeedback] = useState<{type: 'success' | 'error'; text: string} | null>(null);

  if (currentUser.role !== 'ADMIN') {
    return (
      <div className="mx-auto w-full max-w-[920px] px-6 py-16">
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold text-slate-900">Access Denied (HTTP 403)</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Spring Security restricts <code className="font-mono text-slate-900">/admin/**</code> to accounts holding{' '}
            <code className="font-mono text-slate-900">ROLE_ADMIN</code>. Switch to an administrator account in the Mailbox tab to manage users.
          </p>
        </div>
      </div>
    );
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const error = onCreateUser({fullName, email, password, role});
    if (error) {
      setFeedback({type: 'error', text: error});
      return;
    }
    setFeedback({type: 'success', text: `Provisioned ${role} account for ${email.trim().toLowerCase()}.`});
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('USER');
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] px-6 py-6">
      <div className="mb-6 border-b border-slate-200 pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Account Administration
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Mirrors <code className="font-mono text-xs text-slate-700">AdminController.java</code> · Role checks enforced by <code className="font-mono text-xs text-slate-700">@PreAuthorize(&quot;hasRole(&apos;ADMIN&apos;)&quot;)</code>
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mb-5 rounded-md border px-4 py-2.5 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Provision Form */}
      <section className="mb-6 rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Provision New Account</h2>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_1fr_120px_auto] md:items-end"
        >
          <div>
            <label htmlFor="admin-name" className="mb-1 block text-xs font-medium text-slate-600">
              Full Name
            </label>
            <input
              id="admin-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Sam Rivera"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="admin-email" className="mb-1 block text-xs font-medium text-slate-600">
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sam.rivera@postvault.local"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="mb-1 block text-xs font-medium text-slate-600">
              Password (10+ characters)
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="admin-role" className="mb-1 block text-xs font-medium text-slate-600">
              Role
            </label>
            <select
              id="admin-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Create</span>
          </button>
        </form>
      </section>

      {/* Accounts Table */}
      <section className="mb-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Accounts ({users.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Last Login</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-medium text-slate-900">{user.fullName}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{user.email}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{user.role}</td>
                  <td className="px-5 py-3 text-xs font-medium">
                    <span className={user.enabled ? 'text-emerald-700' : 'text-red-700'}>
                      {user.enabled ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-500">
                    {user.lastLoginAt ?? 'Never'}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const err = onToggleUser(user.id);
                          setFeedback(
                            err
                              ? {type: 'error', text: err}
                              : {type: 'success', text: `Updated status for ${user.email}.`}
                          );
                        }}
                        className="rounded-md border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        {user.enabled ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextRole: UserRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
                          const err = onChangeRole(user.id, nextRole);
                          setFeedback(
                            err
                              ? {type: 'error', text: err}
                              : {type: 'success', text: `Changed role for ${user.email} to ${nextRole}.`}
                          );
                        }}
                        className="rounded-md border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        {user.role === 'ADMIN' ? 'Make User' : 'Make Admin'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Logs */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Security Audit Log</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-5 py-2.5 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                    {entry.timestamp}
                  </td>
                  <td className="px-5 py-2.5 font-mono text-xs text-slate-700">
                    {entry.actorEmail}
                  </td>
                  <td className="px-5 py-2.5 font-mono text-xs text-slate-800 whitespace-nowrap">
                    {entry.action}
                  </td>
                  <td className="px-5 py-2.5 text-xs text-slate-600">{entry.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
