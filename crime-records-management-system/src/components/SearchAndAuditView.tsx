import { useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { AuditLog, CaseStatus, CrimeRecord, FirRecord } from '../types';
import { formatEnumLabel, getStatusTextClass } from '../seedData';

interface SearchViewProps {
  crimes: CrimeRecord[];
  firs: FirRecord[];
}

export function SearchView({ crimes, firs }: SearchViewProps) {
  const [caseId, setCaseId] = useState('');
  const [suspect, setSuspect] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [status, setStatus] = useState<'ALL' | CaseStatus>('ALL');
  const [recordType, setRecordType] = useState<'ALL' | 'CRIMES' | 'FIRS'>('ALL');
  const [keyword, setKeyword] = useState('');

  const caseQuery = caseId.trim().toLowerCase();
  const suspectQuery = suspect.trim().toLowerCase();
  const keywordQuery = keyword.trim().toLowerCase();
  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);

  const crimesById = new Map(crimes.map((c) => [c.id, c]));

  const matchingCrimes = invalidDateRange || recordType === 'FIRS'
    ? []
    : crimes.filter((c) => {
        if (caseQuery && !c.caseId.toLowerCase().includes(caseQuery)) return false;
        if (suspectQuery && !c.suspectInfo.toLowerCase().includes(suspectQuery)) return false;
        if (fromDate && c.incidentDate < fromDate) return false;
        if (toDate && c.incidentDate > toDate) return false;
        if (status !== 'ALL' && c.status !== status) return false;
        if (
          keywordQuery &&
          !c.caseId.toLowerCase().includes(keywordQuery) &&
          !c.title.toLowerCase().includes(keywordQuery) &&
          !c.category.toLowerCase().includes(keywordQuery) &&
          !c.location.toLowerCase().includes(keywordQuery) &&
          !c.suspectInfo.toLowerCase().includes(keywordQuery) &&
          !c.assignedOfficer.toLowerCase().includes(keywordQuery) &&
          !c.description.toLowerCase().includes(keywordQuery)
        ) {
          return false;
        }
        return true;
      });

  const matchingFirs = invalidDateRange || recordType === 'CRIMES'
    ? []
    : firs.filter((f) => {
        const linkedCrime = crimesById.get(f.crimeRecordId);
        const suspectInfo = linkedCrime?.suspectInfo ?? '';
        if (
          caseQuery &&
          !f.caseId.toLowerCase().includes(caseQuery) &&
          !f.firNumber.toLowerCase().includes(caseQuery)
        ) {
          return false;
        }
        if (suspectQuery && !suspectInfo.toLowerCase().includes(suspectQuery)) return false;
        if (fromDate && f.filedDate < fromDate) return false;
        if (toDate && f.filedDate > toDate) return false;
        if (status !== 'ALL' && f.status !== status) return false;
        if (
          keywordQuery &&
          !f.firNumber.toLowerCase().includes(keywordQuery) &&
          !f.caseId.toLowerCase().includes(keywordQuery) &&
          !f.policeStation.toLowerCase().includes(keywordQuery) &&
          !f.filedByName.toLowerCase().includes(keywordQuery) &&
          !f.officerInCharge.toLowerCase().includes(keywordQuery) &&
          !f.summary.toLowerCase().includes(keywordQuery) &&
          !suspectInfo.toLowerCase().includes(keywordQuery)
        ) {
          return false;
        }
        return true;
      });

  function clearFilters() {
    setCaseId('');
    setSuspect('');
    setFromDate('');
    setToDate('');
    setStatus('ALL');
    setRecordType('ALL');
    setKeyword('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Search Records &amp; FIRs</h1>
        <p className="mt-1 text-sm text-slate-600">
          Mirrors dynamic Hibernate Criteria API search via <span className="font-mono text-xs text-slate-800">CrimeRecordSpecifications</span> and <span className="font-mono text-xs text-slate-800">FirRecordSpecifications</span>.
        </p>
      </div>

      <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Case ID or FIR Number</label>
            <input
              type="search"
              value={caseId}
              onChange={(e) => setCaseId(e.target.value)}
              placeholder="e.g. CR-2026-0142 or FIR-2026-0881"
              className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Suspect Details</label>
            <input
              type="search"
              value={suspect}
              onChange={(e) => setSuspect(e.target.value)}
              placeholder="e.g. CCTV, contractor, mule KYC"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Date From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Date To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Case Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'ALL' | CaseStatus)}
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="UNDER_INVESTIGATION">Under Investigation</option>
              <option value="CHARGESHEET_FILED">Chargesheet Filed</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Record Type</label>
            <select
              value={recordType}
              onChange={(e) => setRecordType(e.target.value as 'ALL' | 'CRIMES' | 'FIRS')}
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Crime Records &amp; FIRs</option>
              <option value="CRIMES">Crime Records Only</option>
              <option value="FIRS">FIRs Only</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="relative flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-700">General Keyword</label>
            <Search className="pointer-events-none absolute bottom-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Title, category, location, officer, or summary..."
              className="w-full rounded-md border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Filters
          </button>
        </div>

        {invalidDateRange && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            From date cannot be later than To date.
          </div>
        )}
      </div>

      {recordType !== 'FIRS' && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Crime Records ({matchingCrimes.length})
          </h2>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Case ID</th>
                  <th className="px-4 py-3">Title &amp; Location</th>
                  <th className="px-4 py-3">Suspect Details</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Incident Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matchingCrimes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                      No crime records matched your filters.
                    </td>
                  </tr>
                ) : (
                  matchingCrimes.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">{c.caseId}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{c.title}</div>
                        <div className="text-xs text-slate-500">{c.location}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{c.suspectInfo || '—'}</td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{c.category}</td>
                      <td className={`px-4 py-3 text-xs whitespace-nowrap ${getStatusTextClass(c.status)}`}>
                        {formatEnumLabel(c.status)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">{c.incidentDate}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {recordType !== 'CRIMES' && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            FIR Records ({matchingFirs.length})
          </h2>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">FIR Number</th>
                  <th className="px-4 py-3">Case ID</th>
                  <th className="px-4 py-3">Station &amp; Summary</th>
                  <th className="px-4 py-3">Suspect Details</th>
                  <th className="px-4 py-3">Officer</th>
                  <th className="px-4 py-3">Filed Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matchingFirs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                      No FIR records matched your filters.
                    </td>
                  </tr>
                ) : (
                  matchingFirs.map((f) => {
                    const linkedCrime = crimesById.get(f.crimeRecordId);
                    return (
                      <tr key={f.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">{f.firNumber}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">{f.caseId}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{f.policeStation}</div>
                          <div className="text-xs text-slate-500">{f.summary}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">{linkedCrime?.suspectInfo || '—'}</td>
                        <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{f.officerInCharge}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">{f.filedDate}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function AuditLogsView({ logs }: { logs: AuditLog[] }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Audit Logs</h1>
        <p className="mt-1 text-sm text-slate-600">
          Immutable log of CRUD operations, logins, access denials, and escalations persisted in <span className="font-mono text-xs text-slate-800">audit_logs</span>.
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">{log.timestamp}</td>
                <td className="px-4 py-3 text-slate-900 whitespace-nowrap">{log.actorEmail}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">{log.actorRole}</td>
                <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">{log.action}</td>
                <td className="px-4 py-3 font-mono text-xs text-blue-700 whitespace-nowrap">{log.entityRef}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
