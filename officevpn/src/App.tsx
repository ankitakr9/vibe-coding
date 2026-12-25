import { useEffect, useState } from 'react';
import {
  KeyRound,
  Menu,
  Network,
  ScrollText,
  Users,
  X,
} from 'lucide-react';
import {
  generateSaltBase64,
  type HandshakeBundle,
} from './lib/cryptoEngine';
import {
  formatSqlTimestamp,
  INITIAL_LOGS,
  INITIAL_USERS,
  type ActiveSession,
  type ConnectionLogEntry,
  type LogEventType,
  type LogStatus,
  type TunnelMessage,
  type VpnUser,
} from './lib/vpnStore';
import { TunnelView } from './components/TunnelView';
import { EncryptionLabView } from './components/EncryptionLabView';
import { AdminUsersView } from './components/AdminUsersView';
import { ConnectionLogsView } from './components/ConnectionLogsView';

type NavTab = 'tunnel' | 'crypto' | 'users' | 'logs';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Network }> = [
  { id: 'tunnel', label: 'Tunnel & Handshake', icon: Network },
  { id: 'crypto', label: 'Encryption Lab', icon: KeyRound },
  { id: 'users', label: 'Admin Users', icon: Users },
  { id: 'logs', label: 'Connection Logs', icon: ScrollText },
];

const BREADCRUMBS: Record<NavTab, string> = {
  tunnel: 'OfficeVPN / Tunnel & Handshake',
  crypto: 'OfficeVPN / Encryption Lab',
  users: 'OfficeVPN / Admin Users',
  logs: 'OfficeVPN / Connection Logs',
};

const STORAGE_USERS_KEY = 'officevpn_users_v1';
const STORAGE_LOGS_KEY = 'officevpn_logs_v1';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('tunnel');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [users, setUsers] = useState<VpnUser[]>(() => loadStored(STORAGE_USERS_KEY, INITIAL_USERS));
  const [logs, setLogs] = useState<ConnectionLogEntry[]>(() => loadStored(STORAGE_LOGS_KEY, INITIAL_LOGS));
  const [sessions, setSessions] = useState<ActiveSession[]>([
    {
      username: 'priya.nair',
      fullName: 'Priya Nair',
      virtualIp: '10.8.0.12',
      clientIp: '192.168.1.44',
      connectedAt: '2026-12-22 14:12:08',
      bytesSent: 1842,
      bytesReceived: 924,
    },
  ]);

  const [connectedUser, setConnectedUser] = useState<VpnUser | null>(null);
  const [handshake, setHandshake] = useState<HandshakeBundle | null>(null);
  const [messages, setMessages] = useState<TunnelMessage[]>([]);
  const [wireFrames, setWireFrames] = useState<string[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
    } catch {
      // ignore storage quota errors
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs));
    } catch {
      // ignore storage quota errors
    }
  }, [logs]);

  const appendLog = (
    username: string,
    clientIp: string,
    virtualIp: string | null,
    eventType: LogEventType,
    status: LogStatus,
    bytesSent: number,
    bytesReceived: number,
    notes: string
  ) => {
    setLogs((prev) => {
      const nextId = prev.length > 0 ? Math.max(...prev.map((l) => l.logId)) + 1 : 101;
      const row: ConnectionLogEntry = {
        logId: nextId,
        username,
        clientIp,
        virtualIp,
        cipherSuite: 'AES-256-GCM / RSA-2048',
        eventType,
        status,
        bytesSent,
        bytesReceived,
        notes,
        eventTime: formatSqlTimestamp(),
      };
      return [row, ...prev];
    });
  };

  const handleConnectSuccess = (user: VpnUser, bundle: HandshakeBundle, clientIp: string) => {
    setConnectedUser(user);
    setHandshake(bundle);
    const now = formatSqlTimestamp();

    setSessions((prev) => {
      const filtered = prev.filter((s) => s.username !== user.username);
      return [
        {
          username: user.username,
          fullName: user.fullName,
          virtualIp: user.virtualIp,
          clientIp,
          connectedAt: now,
          bytesSent: 540,
          bytesReceived: 480,
        },
        ...filtered,
      ];
    });

    setWireFrames((prev) => [
      `IN  <- SERVER_HELLO | rsa2048=${bundle.serverPublicKeyBase64.slice(0, 32)}...`,
      `OUT -> KEY_EXCHANGE | wrappedAes256=${bundle.wrappedAesKeyBase64.slice(0, 32)}...`,
      `IN  <- AUTH_CHALLENGE | iv=${bundle.challengeIvBase64} | cipher=${bundle.challengeCipherBase64.slice(0, 28)}...`,
      `OUT -> LOGIN | cipher=AES-256-GCM(${user.username})`,
      `IN  <- AUTH_OK | virtualIp=${user.virtualIp} | cipherSuite=AES-256-GCM / RSA-2048`,
      ...prev,
    ]);

    appendLog(user.username, clientIp, user.virtualIp, 'CONNECTED', 'SUCCESS', 540, 480, 'RSA-2048 + AES-256-GCM handshake complete');
  };

  const handleAuthFailure = (
    username: string,
    clientIp: string,
    eventType: LogEventType,
    status: LogStatus,
    notes: string
  ) => {
    setWireFrames((prev) => [`IN  <- AUTH_DENIED | user=${username} | reason=${notes}`, ...prev]);
    appendLog(username, clientIp, null, eventType, status, 410, 390, notes);
  };

  const handleDisconnect = (user: VpnUser, reason: string) => {
    const activeSession = sessions.find((s) => s.username === user.username);
    setSessions((prev) => prev.filter((s) => s.username !== user.username));
    if (connectedUser?.username === user.username) {
      setConnectedUser(null);
      setHandshake(null);
    }
    setWireFrames((prev) => [`OUT -> LOGOUT | user=${user.username} | ${reason}`, ...prev]);
    appendLog(
      user.username,
      activeSession?.clientIp ?? '192.168.1.29',
      user.virtualIp,
      reason.toLowerCase().includes('admin') || reason.toLowerCase().includes('revoked') ? 'KICKED' : 'DISCONNECTED',
      'CLOSED',
      activeSession?.bytesSent ?? 0,
      activeSession?.bytesReceived ?? 0,
      reason
    );
  };

  const handleSendMessage = (msg: TunnelMessage, frameBytes: number) => {
    setMessages((prev) => [...prev, msg]);
    setWireFrames((prev) => [
      `OUT -> ${msg.wireFrame.slice(0, 120)}${msg.wireFrame.length > 120 ? '...' : ''}`,
      ...prev,
    ]);
    setSessions((prev) =>
      prev.map((s) =>
        s.username === msg.sender
          ? { ...s, bytesSent: s.bytesSent + frameBytes, bytesReceived: s.bytesReceived + Math.round(frameBytes * 0.45) }
          : s
      )
    );
  };

  const handleAddUser = (input: {
    username: string;
    fullName: string;
    email: string;
    department: string;
    role: 'ADMIN' | 'USER';
    password: string;
  }): string | null => {
    const uname = input.username.trim().toLowerCase();
    if (!uname) return 'Username is required.';
    if (users.some((u) => u.username.toLowerCase() === uname)) {
      return `Username "${uname}" already exists.`;
    }
    const maxOctet = users.reduce((max, u) => {
      const parts = u.virtualIp.split('.');
      const num = parseInt(parts[3] ?? '10', 10);
      return Number.isFinite(num) && num > max ? num : max;
    }, 10);
    const nextId = users.reduce((max, u) => (u.userId > max ? u.userId : max), 0) + 1;
    const newUser: VpnUser = {
      userId: nextId,
      username: uname,
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      department: input.department.trim(),
      role: input.role,
      virtualIp: `10.8.0.${Math.min(maxOctet + 1, 254)}`,
      active: true,
      passwordSalt: generateSaltBase64(),
      passwordHint: input.password,
      createdAt: formatSqlTimestamp(),
    };
    setUsers((prev) => [...prev, newUser]);
    return null;
  };

  const handleToggleAccess = (userId: number) => {
    const target = users.find((u) => u.userId === userId);
    if (!target) return;
    const nextActive = !target.active;
    setUsers((prev) => prev.map((u) => (u.userId === userId ? { ...u, active: nextActive } : u)));
    if (!nextActive && sessions.some((s) => s.username === target.username)) {
      handleDisconnect(target, 'VPN access revoked by admin');
    }
  };

  const handleDeleteUser = (userId: number) => {
    const target = users.find((u) => u.userId === userId);
    if (!target) return;
    if (sessions.some((s) => s.username === target.username)) {
      handleDisconnect(target, 'Account deleted by admin');
    }
    setUsers((prev) => prev.filter((u) => u.userId !== userId));
  };

  const handleKickSession = (username: string) => {
    const target = users.find((u) => u.username === username);
    if (target) {
      handleDisconnect(target, 'Terminated by administrator');
    } else {
      setSessions((prev) => prev.filter((s) => s.username !== username));
    }
  };

  const renderNav = () => (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveTab(item.id);
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              active
                ? 'bg-blue-50 text-blue-800'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 p-4 justify-between">
        <div className="space-y-6">
          <div className="px-2 pt-1">
            <div className="font-display text-lg font-bold tracking-tight text-slate-900">OfficeVPN</div>
            <div className="text-xs text-slate-500 mt-0.5">Java Sockets · MySQL · JavaFX</div>
          </div>
          {renderNav()}
        </div>

        <div className="border-t border-slate-200 pt-4 px-2 text-xs text-slate-500 space-y-1">
          <div className="font-medium text-slate-700">Project Stack</div>
          <div>Core Java 17 · java.net Sockets</div>
          <div>javax.crypto · MySQL JDBC</div>
          <div>JavaFX 21</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 p-4 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <div className="font-display text-lg font-bold text-slate-900">OfficeVPN</div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1 text-slate-500 hover:text-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNav()}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-700 truncate">{BREADCRUMBS[activeTab]}</div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1360px] w-full mx-auto">
          {activeTab === 'tunnel' && (
            <TunnelView
              users={users}
              sessions={sessions}
              connectedUser={connectedUser}
              handshake={handshake}
              messages={messages}
              wireFrames={wireFrames}
              onConnectSuccess={handleConnectSuccess}
              onAuthFailure={handleAuthFailure}
              onDisconnect={handleDisconnect}
              onSendMessage={handleSendMessage}
            />
          )}

          {activeTab === 'crypto' && <EncryptionLabView />}

          {activeTab === 'users' && (
            <AdminUsersView
              users={users}
              sessions={sessions}
              onAddUser={handleAddUser}
              onToggleAccess={handleToggleAccess}
              onDeleteUser={handleDeleteUser}
              onKickSession={handleKickSession}
            />
          )}

          {activeTab === 'logs' && <ConnectionLogsView logs={logs} />}
        </main>
      </div>
    </div>
  );
}
