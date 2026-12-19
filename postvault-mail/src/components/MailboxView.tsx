import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Inbox,
  Lock,
  PenSquare,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import {MailFolder, PreviewEmail, PreviewUser} from '../types';

interface MailboxViewProps {
  currentUser: PreviewUser;
  emails: PreviewEmail[];
  onSendEmail: (payload: {to: string; cc: string; subject: string; body: string}) => void;
  onSyncPop3: () => number;
  onSelectEmail: (emailId: number) => void;
  onDeleteEmail: (emailId: number) => void;
}

export const MailboxView: React.FC<MailboxViewProps> = ({
  currentUser,
  emails,
  onSendEmail,
  onSyncPop3,
  onSelectEmail,
  onDeleteEmail,
}) => {
  const [activeFolder, setActiveFolder] = useState<MailFolder>('inbox');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(101);
  const [isComposing, setIsComposing] = useState(false);
  const [showEncrypted, setShowEncrypted] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [banner, setBanner] = useState<{type: 'success' | 'error'; text: string} | null>(null);

  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const counts = useMemo(() => {
    const inboxUnread = emails.filter((e) => e.folder === 'inbox' && !e.read).length;
    const sent = emails.filter((e) => e.folder === 'sent').length;
    const trash = emails.filter((e) => e.folder === 'trash').length;
    return {inboxUnread, sent, trash};
  }, [emails]);

  const folderEmails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return emails.filter((e) => {
      if (e.folder !== activeFolder) return false;
      if (!q) return true;
      return (
        e.subject.toLowerCase().includes(q) ||
        e.senderAddress.toLowerCase().includes(q) ||
        e.recipientAddress.toLowerCase().includes(q)
      );
    });
  }, [emails, activeFolder, searchQuery]);

  const selectedEmail = useMemo(
    () => emails.find((e) => e.id === selectedId) ?? null,
    [emails, selectedId]
  );

  const handleOpenEmail = (email: PreviewEmail) => {
    setIsComposing(false);
    setSelectedId(email.id);
    setShowEncrypted(false);
    if (!email.read) {
      onSelectEmail(email.id);
    }
  };

  const handleSync = () => {
    setIsSyncing(true);
    setBanner(null);
    window.setTimeout(() => {
      const fetched = onSyncPop3();
      setIsSyncing(false);
      setActiveFolder('inbox');
      setBanner({
        type: 'success',
        text:
          fetched > 0
            ? `POP3 sync complete: ${fetched} new message fetched, deduplicated by UID, and encrypted with AES-256-GCM.`
            : 'POP3 inbox is up to date. No new unseen Message-ID entries found.',
      });
    }, 350);
  };

  const handleComposeSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanTo = to.replace(/[\r\n]/g, '').trim();
    const cleanSubject = subject.replace(/[\r\n]/g, '').trim();
    const cleanCc = cc.replace(/[\r\n]/g, '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
      setBanner({type: 'error', text: 'Enter a valid recipient email address.'});
      return;
    }
    if (!cleanSubject || !body.trim()) {
      setBanner({type: 'error', text: 'Subject and message body are required.'});
      return;
    }

    onSendEmail({to: cleanTo, cc: cleanCc, subject: cleanSubject, body});
    setTo('');
    setCc('');
    setSubject('');
    setBody('');
    setIsComposing(false);
    setActiveFolder('sent');
    setBanner({
      type: 'success',
      text: `Message submitted via SMTP (TLS 587) to ${cleanTo} and stored in Sent history.`,
    });
  };

  const handleDelete = (email: PreviewEmail) => {
    onDeleteEmail(email.id);
    if (selectedId === email.id) {
      setSelectedId(null);
    }
    setBanner({
      type: 'success',
      text:
        email.folder === 'trash'
          ? 'Message permanently removed from MySQL storage.'
          : 'Message moved to Trash.',
    });
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] px-6 py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Mailbox
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {currentUser.email} · Encrypted SMTP/POP3 mail history
          </p>
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className={`mb-4 flex items-center justify-between rounded-md border px-4 py-2.5 text-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="ml-4 text-xs font-medium underline underline-offset-2 whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid min-h-[600px] grid-cols-1 overflow-hidden rounded-lg border border-slate-200 bg-white lg:grid-cols-[220px_360px_1fr]">
        {/* Sidebar Folders */}
        <aside className="border-b border-slate-200 bg-slate-50/70 p-4 lg:border-b-0 lg:border-r">
          <button
            type="button"
            onClick={() => {
              setIsComposing(true);
              setBanner(null);
            }}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
          >
            <PenSquare className="h-4 w-4" aria-hidden="true" />
            <span>Compose</span>
          </button>

          <nav className="space-y-1" aria-label="Mailbox folders">
            <button
              type="button"
              onClick={() => {
                setActiveFolder('inbox');
                setIsComposing(false);
              }}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                activeFolder === 'inbox' && !isComposing
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Inbox className="h-4 w-4" aria-hidden="true" />
                Inbox
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {counts.inboxUnread}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveFolder('sent');
                setIsComposing(false);
              }}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                activeFolder === 'sent' && !isComposing
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Send className="h-4 w-4" aria-hidden="true" />
                Sent
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {counts.sent}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveFolder('trash');
                setIsComposing(false);
              }}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                activeFolder === 'trash' && !isComposing
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Trash
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {counts.trash}
              </span>
            </button>
          </nav>

          <div className="mt-6 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={handleSync}
              disabled={isSyncing}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncing ? 'Syncing…' : 'Sync POP3'}</span>
            </button>
          </div>
        </aside>

        {/* Message List */}
        <section className="flex flex-col border-b border-slate-200 lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-200 p-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeFolder}…`}
                aria-label="Search messages"
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div className="pv-scroll flex-1 overflow-y-auto divide-y divide-slate-100">
            {folderEmails.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <p className="text-sm font-medium text-slate-700">No messages in {activeFolder}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {activeFolder === 'inbox'
                    ? 'Click Sync POP3 to poll unseen messages.'
                    : 'Messages you send or remove appear here.'}
                </p>
              </div>
            ) : (
              folderEmails.map((email) => {
                const isSelected = !isComposing && selectedId === email.id;
                return (
                  <button
                    key={email.id}
                    type="button"
                    onClick={() => handleOpenEmail(email)}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">
                        {activeFolder === 'sent' ? email.recipientAddress : email.senderAddress}
                      </span>
                      <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                        {email.timestamp.slice(5)}
                      </span>
                    </div>
                    <p
                      className={`mt-1 truncate text-sm ${
                        !email.read ? 'font-semibold text-slate-900' : 'font-normal text-slate-700'
                      }`}
                    >
                      {email.subject}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-mono">{email.protocolUsed}</span>
                      <span aria-hidden="true">·</span>
                      <span>{email.read ? 'Read' : 'Unread'}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Reader / Compose Pane */}
        <section className="flex flex-col bg-white">
          {isComposing ? (
            <form onSubmit={handleComposeSubmit} className="flex flex-1 flex-col p-6">
              <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">Compose Email</h2>
                <button
                  type="button"
                  onClick={() => setIsComposing(false)}
                  className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="compose-to" className="mb-1 block text-xs font-semibold text-slate-700">
                    To
                  </label>
                  <input
                    id="compose-to"
                    type="email"
                    required
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder="recipient@example.com"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
                <div>
                  <label htmlFor="compose-cc" className="mb-1 block text-xs font-semibold text-slate-700">
                    CC (optional, comma-separated)
                  </label>
                  <input
                    id="compose-cc"
                    type="text"
                    value={cc}
                    onChange={(e) => setCc(e.target.value)}
                    placeholder="team@example.com"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
                <div>
                  <label htmlFor="compose-subject" className="mb-1 block text-xs font-semibold text-slate-700">
                    Subject
                  </label>
                  <input
                    id="compose-subject"
                    type="text"
                    required
                    maxLength={200}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Enter subject line"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
                <div>
                  <label htmlFor="compose-body" className="mb-1 block text-xs font-semibold text-slate-700">
                    Message Body
                  </label>
                  <textarea
                    id="compose-body"
                    required
                    rows={10}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Plain-text email body (CRLF headers stripped, encrypted with AES-256-GCM at rest)…"
                    className="w-full resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-relaxed focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-xs text-slate-500">
                  Routes through JavaMail MimeMessageHelper · SMTP STARTTLS 587
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Send via SMTP</span>
                </button>
              </div>
            </form>
          ) : selectedEmail ? (
            <div className="flex flex-1 flex-col">
              <div className="border-b border-slate-200 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <h2 className="text-lg font-semibold leading-snug text-slate-900">
                    {selectedEmail.subject}
                  </h2>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowEncrypted((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{showEncrypted ? 'Show Decrypted' : 'Inspect MySQL Row'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(selectedEmail)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {selectedEmail.folder === 'trash' ? 'Delete Forever' : 'Trash'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <div>
                    <span className="font-medium text-slate-800">From:</span>{' '}
                    {selectedEmail.senderAddress}
                    <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                    <span className="font-medium text-slate-800">To:</span>{' '}
                    {selectedEmail.recipientAddress}
                  </div>
                  {selectedEmail.ccAddresses && (
                    <div>
                      <span className="font-medium text-slate-800">CC:</span>{' '}
                      {selectedEmail.ccAddresses}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-x-2 font-mono text-slate-500">
                    <span>{selectedEmail.protocolUsed}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedEmail.deliveryStatus}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{selectedEmail.timestamp}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{selectedEmail.messageUid}</span>
                  </div>
                </div>
              </div>

              <div className="pv-scroll flex-1 overflow-y-auto p-6">
                {showEncrypted ? (
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-slate-500">
                      Stored representation in MySQL table <code className="font-mono text-slate-800">email_messages.body_encrypted</code> (AES-256-GCM with 12-byte random IV):
                    </p>
                    <pre className="overflow-x-auto rounded-md border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 break-all whitespace-pre-wrap">
                      {selectedEmail.ciphertextPreview}
                    </pre>
                  </div>
                ) : (
                  <div className="max-w-[68ch] whitespace-pre-wrap text-[15px] leading-relaxed text-slate-800">
                    {selectedEmail.body}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-center">
              <div>
                <p className="text-sm font-medium text-slate-700">Select a message to read</p>
                <p className="mt-1 text-xs text-slate-500">
                  Or click Compose to test SMTP validation and encrypted storage.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
