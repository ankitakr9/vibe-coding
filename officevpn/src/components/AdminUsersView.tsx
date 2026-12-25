import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Unplug, UserCheck, UserX } from 'lucide-react';
import { formatBytes } from '../lib/cryptoEngine';
import type { ActiveSession, VpnUser } from '../lib/vpnStore';

interface AdminUsersViewProps {
  users: VpnUser[];
  sessions: ActiveSession[];
  onAddUser: (input: {
    username: string;
    fullName: string;
    email: string;
    department: string;
    role: 'ADMIN' | 'USER';
    password: string;
  }) => string | null;
  onToggleAccess: (userId: number) => void;
  onDeleteUser: (userId: number) => void;
  onKickSession: (username: string) => void;
}

export function AdminUsersView({
  users,
  sessions,
  onAddUser,
  onToggleAccess,
  onDeleteUser,
  onKickSession,
}: AdminUsersViewProps) {
  const [query, setQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState<'ALL' | 'ACTIVE' | 'REVOKED'>('ALL');
  const [showAddForm, setShowAddForm] = useState(false);

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [role, setRole] = useState<'ADMIN' | 'USER'>('USER');
  const [password, setPassword] = useState('Office@2026');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (accessFilter === 'ACTIVE' && !u.active) return false;
      if (accessFilter === 'REVOKED' && u.active) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.virtualIp.includes(q)
      );
    });
  }, [users, query, accessFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onAddUser({ username, fullName, email, department, role, password });
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setUsername('');
    setFullName('');
    setEmail('');
    setDepartment('Engineering');
    setRole('USER');
    setPassword('Office@2026');
    setShowAddForm(false);
  };

  const sessionMap = new Map(sessions.map((s) => [s.username, s]));

  return (
    <div className="space-y-6">
      {/* Active Socket Sessions */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Active Socket Tunnels</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mirrors the live <span className="font-mono">ConcurrentHashMap</span> registry inside{' '}
              <span className="font-mono">VpnServer.java</span>.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-600 tabular-nums">{sessions.length} connected</span>
        </div>

        {sessions.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500">
            No active VPN client sockets. Open "Tunnel & Handshake" to connect an account.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-medium text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-2.5">Username</th>
                  <th className="px-4 py-2.5">Full Name</th>
                  <th className="px-4 py-2.5">Virtual IP</th>
                  <th className="px-4 py-2.5">Client IP</th>
                  <th className="px-4 py-2.5 text-right">TX / RX</th>
                  <th className="px-4 py-2.5">Connected At</th>
                  <th className="px-5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => (
                  <tr key={s.username} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono font-medium text-slate-900">{s.username}</td>
                    <td className="px-4 py-3 text-slate-700">{s.fullName}</td>
                    <td className="px-4 py-3 font-mono text-slate-700 tabular-nums">{s.virtualIp}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 tabular-nums">{s.clientIp}</td>
                    <td className="px-4 py-3 font-mono text-right text-slate-700 tabular-nums">
                      {formatBytes(s.bytesSent)} / {formatBytes(s.bytesReceived)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">{s.connectedAt}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onKickSession(s.username)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800 whitespace-nowrap"
                      >
                        <Unplug className="w-3.5 h-3.5" />
                        Disconnect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Office Users Directory */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Office Access Directory</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Revoking access updates <span className="font-mono">users.is_active = FALSE</span> and kicks any active
              socket session immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {showAddForm ? 'Close Form' : 'Add Office User'}
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleCreate} className="px-5 py-4 bg-slate-50 border-b border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Username (e.g. kavya.patel)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              />
              <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              />
              <input
                type="text"
                placeholder="Department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'ADMIN' | 'USER')}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              >
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
              <input
                type="password"
                placeholder="Initial Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              />
            </div>
            {formError && <p className="text-xs text-red-700">{formError}</p>}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
              >
                Save User
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Filter Toolbar */}
        <div className="px-5 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search user, department, IP..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
            {(['ALL', 'ACTIVE', 'REVOKED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setAccessFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  accessFilter === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'ALL' ? 'All Users' : tab === 'ACTIVE' ? 'Active' : 'Revoked'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-medium text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-2.5">Username</th>
                <th className="px-4 py-2.5">Employee</th>
                <th className="px-4 py-2.5">Department</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Virtual IP</th>
                <th className="px-4 py-2.5">Access</th>
                <th className="px-5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const isOnline = sessionMap.has(u.username);
                return (
                  <tr key={u.userId} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono font-medium text-slate-900">
                      {u.username}
                      {isOnline && (
                        <span className="ml-2 text-xs font-sans font-medium text-emerald-700">· Online</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-900">{u.fullName}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{u.department}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{u.role}</td>
                    <td className="px-4 py-3 font-mono text-slate-700 tabular-nums">{u.virtualIp}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-medium ${u.active ? 'text-emerald-700' : 'text-red-700'}`}
                      >
                        {u.active ? 'Active' : 'Revoked'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleAccess(u.userId)}
                          className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${
                            u.active ? 'text-amber-700 hover:text-amber-800' : 'text-emerald-700 hover:text-emerald-800'
                          }`}
                        >
                          {u.active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          {u.active ? 'Revoke' : 'Restore'}
                        </button>
                        {u.username !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => onDeleteUser(u.userId)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800 whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-slate-500">
                    No matching office accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
