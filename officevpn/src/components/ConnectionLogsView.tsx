import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { formatBytes } from '../lib/cryptoEngine';
import type { ConnectionLogEntry, LogStatus } from '../lib/vpnStore';

interface ConnectionLogsViewProps {
  logs: ConnectionLogEntry[];
}

export function ConnectionLogsView({ logs }: ConnectionLogsViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LogStatus>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((entry) => {
      if (statusFilter !== 'ALL' && entry.status !== statusFilter) return false;
      if (!q) return true;
      return (
        entry.username.toLowerCase().includes(q) ||
        entry.clientIp.includes(q) ||
        (entry.virtualIp ?? '').includes(q) ||
        entry.eventType.toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q)
      );
    });
  }, [logs, query, statusFilter]);

  const handleExportCsv = () => {
    const header = ['log_id', 'event_time', 'username', 'client_ip', 'virtual_ip', 'cipher_suite', 'event_type', 'status', 'bytes_sent', 'bytes_received', 'notes'];
    const escape = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map((l) =>
      [l.logId, l.eventTime, l.username, l.clientIp, l.virtualIp ?? '', l.cipherSuite, l.eventType, l.status, l.bytesSent, l.bytesReceived, l.notes]
        .map(escape)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'officevpn-connection-logs.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Connection Audit Logs</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mirrors the MySQL <span className="font-mono">connection_logs</span> table updated on every connect, auth
            denial, kick, and disconnect.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      <div className="px-5 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by username, IP, event, notes..."
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
          {(['ALL', 'SUCCESS', 'DENIED', 'CLOSED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs font-medium text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-5 py-2.5">Timestamp</th>
              <th className="px-4 py-2.5">Username</th>
              <th className="px-4 py-2.5">Client IP</th>
              <th className="px-4 py-2.5">Virtual IP</th>
              <th className="px-4 py-2.5">Event</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">TX / RX</th>
              <th className="px-5 py-2.5">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((entry) => (
              <tr key={entry.logId} className="hover:bg-slate-50">
                <td className="px-5 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {entry.eventTime}
                </td>
                <td className="px-4 py-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                  {entry.username}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                  {entry.clientIp}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                  {entry.virtualIp ?? '—'}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">{entry.eventType}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span
                    className={`text-xs font-medium ${
                      entry.status === 'SUCCESS'
                        ? 'text-emerald-700'
                        : entry.status === 'DENIED'
                        ? 'text-red-700'
                        : 'text-slate-600'
                    }`}
                  >
                    {entry.status}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-right text-slate-600 tabular-nums whitespace-nowrap">
                  {formatBytes(entry.bytesSent)} / {formatBytes(entry.bytesReceived)}
                </td>
                <td className="px-5 py-3 text-xs text-slate-600">{entry.notes}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-sm text-slate-500">
                  No log entries match your current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
