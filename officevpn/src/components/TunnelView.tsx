import { useState } from 'react';
import { ArrowRight, Lock, RefreshCw, Send, ShieldAlert, ShieldCheck, Unplug } from 'lucide-react';
import {
  decryptAesGcm,
  encryptAesGcm,
  formatBytes,
  performRsaAesHandshake,
  type HandshakeBundle,
} from '../lib/cryptoEngine';
import type { ActiveSession, LogEventType, LogStatus, TunnelMessage, VpnUser } from '../lib/vpnStore';

interface TunnelViewProps {
  users: VpnUser[];
  sessions: ActiveSession[];
  connectedUser: VpnUser | null;
  handshake: HandshakeBundle | null;
  messages: TunnelMessage[];
  wireFrames: string[];
  onConnectSuccess: (user: VpnUser, bundle: HandshakeBundle, clientIp: string) => void;
  onAuthFailure: (username: string, clientIp: string, eventType: LogEventType, status: LogStatus, notes: string) => void;
  onDisconnect: (user: VpnUser, reason: string) => void;
  onSendMessage: (msg: TunnelMessage, frameBytes: number) => void;
}

export function TunnelView({
  users,
  sessions,
  connectedUser,
  handshake,
  messages,
  wireFrames,
  onConnectSuccess,
  onAuthFailure,
  onDisconnect,
  onSendMessage,
}: TunnelViewProps) {
  const [selectedUsername, setSelectedUsername] = useState(users[1]?.username ?? users[0]?.username ?? 'admin');
  const [passwordInput, setPasswordInput] = useState('Office@2026');
  const [clientIp, setClientIp] = useState('192.168.1.29');
  const [serverPort, setServerPort] = useState('9443');
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [handshakeSteps, setHandshakeSteps] = useState<string[]>([]);

  const [target, setTarget] = useState('BROADCAST');
  const [draft, setDraft] = useState('');
  const [showCiphertext, setShowCiphertext] = useState(true);
  const [sending, setSending] = useState(false);
  const [decryptPreview, setDecryptPreview] = useState<Record<string, string>>({});

  const selectedUserObj = users.find((u) => u.username === selectedUsername);

  const handleSelectUser = (username: string) => {
    setSelectedUsername(username);
    setAuthError(null);
    const match = users.find((u) => u.username === username);
    if (match) {
      setPasswordInput(match.passwordHint);
    }
  };

  const handleConnect = async () => {
    setConnecting(true);
    setAuthError(null);
    setHandshakeSteps([]);
    try {
      const steps: string[] = [];
      steps.push(`1. TCP Socket opened to 127.0.0.1:${serverPort} from ${clientIp}`);
      setHandshakeSteps([...steps]);

      const bundle = await performRsaAesHandshake();
      steps.push(`2. SERVER_HELLO received — RSA-2048 public key loaded (${bundle.durationMs} ms)`);
      steps.push(`3. KEY_EXCHANGE sent — AES-256 session key (${bundle.aesKeyFingerprint}...) wrapped with RSA-OAEP`);
      steps.push(`4. AUTH_CHALLENGE verified — random nonce decrypted via AES-256-GCM`);
      setHandshakeSteps([...steps]);

      const match = users.find((u) => u.username === selectedUsername.trim());
      if (!match) {
        const msg = 'Unknown username';
        onAuthFailure(selectedUsername.trim() || 'unknown', clientIp, 'AUTH_FAILED', 'DENIED', msg);
        setAuthError(msg);
        steps.push(`5. AUTH_DENIED — ${msg}`);
        setHandshakeSteps([...steps]);
        return;
      }

      if (passwordInput !== match.passwordHint) {
        const msg = 'Invalid password';
        onAuthFailure(match.username, clientIp, 'AUTH_FAILED', 'DENIED', msg);
        setAuthError(msg);
        steps.push(`5. AUTH_DENIED — ${msg}`);
        setHandshakeSteps([...steps]);
        return;
      }

      if (!match.active) {
        const msg = 'VPN access has been revoked by admin';
        onAuthFailure(match.username, clientIp, 'ACCESS_REVOKED', 'DENIED', msg);
        setAuthError(msg);
        steps.push(`5. AUTH_DENIED — ${msg}`);
        setHandshakeSteps([...steps]);
        return;
      }

      steps.push(`5. AUTH_OK — Assigned virtual IP ${match.virtualIp} and logged to MySQL connection_logs`);
      setHandshakeSteps([...steps]);
      onConnectSuccess(match, bundle, clientIp);
    } finally {
      setConnecting(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectedUser || !handshake || !draft.trim() || sending) return;
    setSending(true);
    try {
      const plaintext = draft.trim();
      const encrypted = await encryptAesGcm('MSG', connectedUser.username, target, plaintext, handshake.sessionKey);
      const id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
      const msg: TunnelMessage = {
        id,
        sender: connectedUser.username,
        target,
        plaintext,
        ivBase64: encrypted.ivBase64,
        ciphertextBase64: encrypted.ciphertextBase64,
        sha256DigestHex: encrypted.sha256DigestHex,
        wireFrame: encrypted.wireFrame,
        sentAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      };
      onSendMessage(msg, new TextEncoder().encode(encrypted.wireFrame).length);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  const handleVerifyDecrypt = async (msg: TunnelMessage) => {
    if (!handshake) return;
    try {
      const verified = await decryptAesGcm(msg.ivBase64, msg.ciphertextBase64, handshake.sessionKey);
      setDecryptPreview((prev) => ({ ...prev, [msg.id]: `Verified tag · "${verified}"` }));
    } catch {
      setDecryptPreview((prev) => ({ ...prev, [msg.id]: 'GCM tag verification failed' }));
    }
  };

  const totalTx = sessions.reduce((acc, s) => acc + s.bytesSent, 0);
  const totalRx = sessions.reduce((acc, s) => acc + s.bytesReceived, 0);

  return (
    <div className="space-y-6">
      {/* Architecture Strip */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Office VPN Tunnel Architecture</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Browser WebCrypto runs the exact RSA-2048 OAEP + AES-256-GCM handshake implemented in{' '}
              <span className="font-mono text-xs text-slate-700">EncryptionUtil.java</span> and{' '}
              <span className="font-mono text-xs text-slate-700">VpnServer.java</span>.
            </p>
          </div>
          <div className="flex items-center gap-6 text-sm shrink-0">
            <div>
              <div className="text-xs text-slate-500">Active Tunnels</div>
              <div className="font-mono font-semibold text-slate-900 tabular-nums">{sessions.length}</div>
            </div>
            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
            <div>
              <div className="text-xs text-slate-500">Traffic (TX / RX)</div>
              <div className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatBytes(totalTx)} / {formatBytes(totalRx)}
              </div>
            </div>
            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
            <div>
              <div className="text-xs text-slate-500">Cipher Suite</div>
              <div className="font-mono font-medium text-slate-900">AES-256-GCM</div>
            </div>
          </div>
        </div>

        {/* Clean 4-Node Flow */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
          <div className="border border-slate-200 rounded-md p-3 bg-slate-50 flex flex-col justify-between">
            <div className="text-xs text-slate-500">JavaFX Client</div>
            <div className="font-mono text-sm font-medium text-slate-900 mt-1">VpnClient.java</div>
            <div className="text-xs text-slate-600 mt-1.5">
              {connectedUser ? `${connectedUser.username} (${connectedUser.virtualIp})` : 'Disconnected'}
            </div>
          </div>

          <div className="border border-slate-200 rounded-md p-3 bg-slate-50 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Encrypted Socket</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="font-mono text-sm font-medium text-slate-900 mt-1">TCP :{serverPort}</div>
            <div className="text-xs text-slate-600 mt-1.5">
              {handshake ? `Key ${handshake.aesKeyFingerprint}...` : 'Awaiting RSA-2048 exchange'}
            </div>
          </div>

          <div className="border border-slate-200 rounded-md p-3 bg-slate-50 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Multi-Threaded Hub</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="font-mono text-sm font-medium text-slate-900 mt-1">VpnServer.java</div>
            <div className="text-xs text-slate-600 mt-1.5">ServerSocket + ExecutorService</div>
          </div>

          <div className="border border-slate-200 rounded-md p-3 bg-slate-50 flex flex-col justify-between">
            <div className="text-xs text-slate-500">MySQL JDBC</div>
            <div className="font-mono text-sm font-medium text-slate-900 mt-1">DatabaseManager.java</div>
            <div className="text-xs text-slate-600 mt-1.5">users · connection_logs · messages</div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Client Socket Connection Panel */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Client Socket Connection</h3>
            <span
              className={`text-xs font-medium ${
                connectedUser ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {connectedUser ? 'Connected' : 'Idle'}
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="vpn-user">
                Office Account
              </label>
              <select
                id="vpn-user"
                value={selectedUsername}
                onChange={(e) => handleSelectUser(e.target.value)}
                disabled={!!connectedUser}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50 disabled:text-slate-500"
              >
                {users.map((u) => (
                  <option key={u.userId} value={u.username}>
                    {u.username} — {u.department} ({u.active ? 'Active' : 'Revoked'})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="vpn-pass">
                  Password
                </label>
                <input
                  id="vpn-pass"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  disabled={!!connectedUser}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="vpn-port">
                  TCP Port
                </label>
                <input
                  id="vpn-port"
                  type="text"
                  value={serverPort}
                  onChange={(e) => setServerPort(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  disabled={!!connectedUser}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50 tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="vpn-ip">
                Client Source IP
              </label>
              <input
                id="vpn-ip"
                type="text"
                value={clientIp}
                onChange={(e) => setClientIp(e.target.value)}
                disabled={!!connectedUser}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50 tabular-nums"
              />
            </div>

            {selectedUserObj && !selectedUserObj.active && !connectedUser && (
              <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  This account is currently revoked. Connecting will test the server access-denial check and record an{' '}
                  <span className="font-mono">ACCESS_REVOKED</span> audit row.
                </span>
              </div>
            )}

            {authError && (
              <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md p-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>Handshake rejected: {authError}</span>
              </div>
            )}

            {connectedUser ? (
              <button
                type="button"
                onClick={() => onDisconnect(connectedUser, 'Session ended cleanly')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors whitespace-nowrap"
              >
                <Unplug className="w-4 h-4" />
                Disconnect Tunnel
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConnect}
                disabled={connecting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
              >
                {connecting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                {connecting ? 'Running RSA-2048 Handshake...' : 'Establish Encrypted Tunnel'}
              </button>
            )}
          </div>

          {/* Handshake Transcript */}
          <div className="pt-3 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-600 mb-2">Handshake Sequence</div>
            {handshakeSteps.length === 0 ? (
              <p className="text-xs text-slate-400">
                Click "Establish Encrypted Tunnel" to run a real RSA-2048 OAEP key exchange and verify credentials.
              </p>
            ) : (
              <ol className="space-y-1.5 font-mono text-xs text-slate-700">
                {handshakeSteps.map((line, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {line}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        {/* Right: Encrypted Channel & Wire Frame Inspector */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Encrypted Office Channel</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Messages are encrypted with AES-256-GCM before leaving the client socket.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showCiphertext}
                onChange={(e) => setShowCiphertext(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              Show Wire Ciphertext
            </label>
          </div>

          {/* Decrypted Messages */}
          <div className="border border-slate-200 rounded-md bg-slate-50 min-h-[210px] max-h-[280px] overflow-y-auto divide-y divide-slate-200">
            {messages.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {connectedUser
                  ? 'Tunnel is ready. Send a message below to inspect its real AES-256-GCM ciphertext.'
                  : 'Connect a client on the left to start sending encrypted messages through the socket tunnel.'}
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="p-3 bg-white">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      <span className="font-medium text-slate-900">{msg.sender}</span>
                      <span className="mx-1.5" aria-hidden="true">→</span>
                      <span className="font-mono">{msg.target}</span>
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono tabular-nums">{msg.sentAt}</span>
                      <button
                        type="button"
                        onClick={() => handleVerifyDecrypt(msg)}
                        className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-medium whitespace-nowrap"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verify Tag
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-900 mt-1">{msg.plaintext}</p>
                  {decryptPreview[msg.id] && (
                    <div className="text-xs font-mono text-emerald-700 mt-1">{decryptPreview[msg.id]}</div>
                  )}
                  {showCiphertext && (
                    <div className="mt-2 font-mono text-[11px] bg-slate-900 text-slate-200 rounded px-2.5 py-1.5 break-all">
                      iv={msg.ivBase64} · cipher={msg.ciphertextBase64}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Composer */}
          <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2">
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              disabled={!connectedUser}
              aria-label="Message recipient"
              className="px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50"
            >
              <option value="BROADCAST">BROADCAST</option>
              {users
                .filter((u) => u.active && u.username !== connectedUser?.username)
                .map((u) => (
                  <option key={u.userId} value={u.username}>
                    {u.username}
                  </option>
                ))}
            </select>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={!connectedUser}
              placeholder={
                connectedUser
                  ? 'Write an office message to encrypt and transmit...'
                  : 'Connect tunnel first to send messages'
              }
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50"
            />

            <button
              type="submit"
              disabled={!connectedUser || !draft.trim() || sending}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>

          {/* Raw Wire Frame Log */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-600">
                Wire Protocol Frames (<span className="font-mono">VpnPacket.encode()</span>)
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">{wireFrames.length} frames</span>
            </div>
            <div className="bg-slate-900 text-slate-200 rounded-md p-3 font-mono text-[11px] leading-relaxed h-36 overflow-y-auto">
              {wireFrames.length === 0 ? (
                <div className="text-slate-400">No socket frames transmitted yet.</div>
              ) : (
                wireFrames.map((frame, i) => (
                  <div key={i} className="truncate hover:whitespace-normal hover:break-all py-0.5">
                    {frame}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
