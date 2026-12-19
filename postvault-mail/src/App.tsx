import {useState} from 'react';
import {AdminView} from './components/AdminView';
import {MailboxView} from './components/MailboxView';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_EMAILS,
  INITIAL_USERS,
  POP3_SYNC_POOL,
  makeCiphertextPreview,
} from './data/seedPreview';
import {
  AuditEntry,
  PreviewEmail,
  PreviewUser,
  UserRole,
  WorkspaceTab,
} from './types';

function currentTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const NAV_ITEMS: Array<{id: WorkspaceTab; label: string}> = [
  {id: 'mailbox', label: 'Mailbox'},
  {id: 'admin', label: 'Admin'},
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('mailbox');
  const [users, setUsers] = useState<PreviewUser[]>(INITIAL_USERS);
  const [currentUserId, setCurrentUserId] = useState<number>(1);
  const [emails, setEmails] = useState<PreviewEmail[]>(INITIAL_EMAILS);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>(INITIAL_AUDIT_LOGS);
  const [syncCursor, setSyncCursor] = useState(0);

  const currentUser = users.find((u) => u.id === currentUserId) ?? users[0];

  const pushAudit = (actorEmail: string, action: string, details: string) => {
    setAuditLogs((prev) => [
      {id: Date.now() + Math.random(), actorEmail, action, details, timestamp: currentTimestamp()},
      ...prev,
    ]);
  };

  const handleSendEmail = (payload: {to: string; cc: string; subject: string; body: string}) => {
    const newMsg: PreviewEmail = {
      id: Date.now(),
      ownerEmail: currentUser.email,
      folder: 'sent',
      senderAddress: currentUser.email,
      recipientAddress: payload.to,
      ccAddresses: payload.cc || undefined,
      subject: payload.subject,
      body: payload.body,
      ciphertextPreview: makeCiphertextPreview(payload.subject + payload.body),
      messageUid: `<smtp-${Date.now()}@postvault.local>`,
      protocolUsed: 'SMTP',
      deliveryStatus: 'SENT',
      read: true,
      timestamp: currentTimestamp(),
    };
    setEmails((prev) => [newMsg, ...prev]);
    pushAudit(currentUser.email, 'EMAIL_SENT_SMTP', `Sent message to ${payload.to}`);
  };

  const handleSyncPop3 = (): number => {
    if (syncCursor >= POP3_SYNC_POOL.length) {
      pushAudit(currentUser.email, 'INBOX_SYNC_POP3', 'Fetched 0 new message(s) via POP3.');
      return 0;
    }
    const next = POP3_SYNC_POOL[syncCursor];
    setSyncCursor((c) => c + 1);
    const created: PreviewEmail = {
      ...next,
      id: Date.now(),
      ownerEmail: currentUser.email,
      folder: 'inbox',
      recipientAddress: currentUser.email,
      read: false,
      timestamp: currentTimestamp(),
      ciphertextPreview: makeCiphertextPreview(next.subject + next.body),
    };
    setEmails((prev) => [created, ...prev]);
    pushAudit(currentUser.email, 'INBOX_SYNC_POP3', 'Fetched 1 new message(s) via POP3.');
    return 1;
  };

  const handleSelectEmail = (emailId: number) => {
    setEmails((prev) => prev.map((e) => (e.id === emailId ? {...e, read: true} : e)));
  };

  const handleDeleteEmail = (emailId: number) => {
    setEmails((prev) => {
      const target = prev.find((e) => e.id === emailId);
      if (!target) return prev;
      if (target.folder === 'trash') {
        pushAudit(currentUser.email, 'EMAIL_DELETED', `Permanently deleted message #${emailId}`);
        return prev.filter((e) => e.id !== emailId);
      }
      return prev.map((e) => (e.id === emailId ? {...e, folder: 'trash'} : e));
    });
  };

  const handleCreateUser = (payload: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
  }): string | null => {
    const normalized = payload.email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return 'An account with that email address already exists.';
    }
    if (payload.password.length < 10) {
      return 'Password must be at least 10 characters long.';
    }
    const created: PreviewUser = {
      id: Date.now(),
      fullName: payload.fullName.trim(),
      email: normalized,
      role: payload.role,
      enabled: true,
      createdAt: currentTimestamp(),
      lastLoginAt: null,
    };
    setUsers((prev) => [created, ...prev]);
    pushAudit(currentUser.email, 'ACCOUNT_CREATED', `Created ${payload.role} account ${normalized}`);
    return null;
  };

  const handleToggleUser = (userId: number): string | null => {
    const target = users.find((u) => u.id === userId);
    if (!target) return 'Account not found.';
    if (target.id === currentUser.id) {
      return 'Administrators cannot disable their own account.';
    }
    const nextEnabled = !target.enabled;
    setUsers((prev) => prev.map((u) => (u.id === userId ? {...u, enabled: nextEnabled} : u)));
    pushAudit(
      currentUser.email,
      nextEnabled ? 'ACCOUNT_ENABLED' : 'ACCOUNT_DISABLED',
      `Updated status for ${target.email}`
    );
    return null;
  };

  const handleChangeRole = (userId: number, role: UserRole): string | null => {
    const target = users.find((u) => u.id === userId);
    if (!target) return 'Account not found.';
    if (target.id === currentUser.id && role !== 'ADMIN') {
      return 'Administrators cannot remove their own ADMIN role.';
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? {...u, role} : u)));
    pushAudit(
      currentUser.email,
      'ROLE_UPDATED',
      `Changed role for ${target.email} to ${role}`
    );
    return null;
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => setActiveTab('mailbox')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            PostVault Mail
          </button>

          <nav className="flex items-center gap-6" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`border-b-2 py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <select
              aria-label="Active account"
              value={currentUser.id}
              onChange={(e) => setCurrentUserId(Number(e.target.value))}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {users
                .filter((u) => u.enabled)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.role})
                  </option>
                ))}
            </select>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeTab === 'mailbox' && (
          <MailboxView
            currentUser={currentUser}
            emails={emails}
            onSendEmail={handleSendEmail}
            onSyncPop3={handleSyncPop3}
            onSelectEmail={handleSelectEmail}
            onDeleteEmail={handleDeleteEmail}
          />
        )}
        {activeTab === 'admin' && (
          <AdminView
            currentUser={currentUser}
            users={users}
            auditLogs={auditLogs}
            onCreateUser={handleCreateUser}
            onToggleUser={handleToggleUser}
            onChangeRole={handleChangeRole}
          />
        )}
      </main>
    </div>
  );
}
