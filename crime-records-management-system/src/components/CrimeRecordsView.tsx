import { useState, FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { CaseStatus, CrimeRecord, FirRecord, SeverityLevel } from '../types';
import { formatEnumLabel, getStatusTextClass } from '../seedData';

interface CrimeRecordsViewProps {
  crimes: CrimeRecord[];
  firs: FirRecord[];
  onCreate: (record: Omit<CrimeRecord, 'id' | 'createdAt'>) => void;
  onUpdate: (id: number, record: Omit<CrimeRecord, 'id' | 'createdAt'>) => void;
  onDelete: (id: number) => void;
}

const STATUS_OPTIONS: Array<'ALL' | CaseStatus> = [
  'ALL',
  'OPEN',
  'UNDER_INVESTIGATION',
  'CHARGESHEET_FILED',
  'CLOSED',
];

const EMPTY_FORM: Omit<CrimeRecord, 'id' | 'createdAt'> = {
  caseId: '',
  title: '',
  category: 'Burglary',
  severity: 'MEDIUM',
  status: 'OPEN',
  location: '',
  incidentDate: '2026-12-29',
  penalSection: '',
  suspectInfo: '',
  assignedOfficer: 'Insp. Rajesh Kulkarni',
  description: '',
};

export function CrimeRecordsView({ crimes, firs, onCreate, onUpdate, onDelete }: CrimeRecordsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | CaseStatus>('ALL');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const filtered = crimes.filter((c) => {
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.caseId.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q) ||
      c.assignedOfficer.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  function openCreate() {
    const nextSeq = String(146 + crimes.length).padStart(4, '0');
    setEditingId(null);
    setForm({ ...EMPTY_FORM, caseId: `CR-2026-${nextSeq}` });
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(record: CrimeRecord) {
    setEditingId(record.id);
    setForm({
      caseId: record.caseId,
      title: record.title,
      category: record.category,
      severity: record.severity,
      status: record.status,
      location: record.location,
      incidentDate: record.incidentDate,
      penalSection: record.penalSection,
      suspectInfo: record.suspectInfo,
      assignedOfficer: record.assignedOfficer,
      description: record.description,
    });
    setFormError('');
    setModalOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.caseId.trim() || !form.title.trim() || !form.location.trim()) {
      setFormError('Case ID, title, and location are required.');
      return;
    }
    const duplicate = crimes.some(
      (c) => c.caseId.toLowerCase() === form.caseId.trim().toLowerCase() && c.id !== editingId
    );
    if (duplicate) {
      setFormError(`Case ID ${form.caseId} already exists.`);
      return;
    }
    if (editingId !== null) {
      onUpdate(editingId, { ...form, caseId: form.caseId.trim().toUpperCase() });
    } else {
      onCreate({ ...form, caseId: form.caseId.trim().toUpperCase() });
    }
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Crime Records</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, update, and remove case entries mapped to <span className="font-mono text-xs text-slate-800">crime_records</span> in MySQL.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Crime Record
        </button>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-md bg-slate-100 p-1">
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status === 'ALL' ? 'All Cases' : formatEnumLabel(status)}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by Case ID, title, or location..."
          className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none md:w-72"
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <th className="px-4 py-3">Case ID</th>
              <th className="px-4 py-3">Incident Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Linked FIR</th>
              <th className="px-4 py-3">Incident Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                  No crime records match the selected filter.
                </td>
              </tr>
            ) : (
              filtered.map((record) => {
                const linkedFir = firs.find((f) => f.crimeRecordId === record.id);
                return (
                  <tr key={record.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {record.caseId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{record.title}</div>
                      <div className="text-xs text-slate-500">
                        {record.location} · {record.assignedOfficer}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{record.category}</td>
                    <td className={`px-4 py-3 text-xs whitespace-nowrap ${getStatusTextClass(record.severity)}`}>
                      {formatEnumLabel(record.severity)}
                    </td>
                    <td className={`px-4 py-3 text-xs whitespace-nowrap ${getStatusTextClass(record.status)}`}>
                      {formatEnumLabel(record.status)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {linkedFir ? linkedFir.firNumber : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {record.incidentDate}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(record)}
                          aria-label={`Edit ${record.caseId}`}
                          className="rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(record.id)}
                          aria-label={`Delete ${record.caseId}`}
                          className="rounded p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editingId !== null ? 'Edit Crime Record' : 'Create Crime Record'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
              {formError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Case ID</label>
                  <input
                    required
                    value={form.caseId}
                    onChange={(e) => setForm({ ...form, caseId: e.target.value })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option>Burglary</option>
                    <option>Cybercrime</option>
                    <option>Auto Theft</option>
                    <option>Theft</option>
                    <option>Property Damage</option>
                    <option>Assault</option>
                    <option>Fraud</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Incident Title</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Severity</label>
                  <select
                    value={form.severity}
                    onChange={(e) => setForm({ ...form, severity: e.target.value as SeverityLevel })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as CaseStatus })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="OPEN">Open</option>
                    <option value="UNDER_INVESTIGATION">Under Investigation</option>
                    <option value="CHARGESHEET_FILED">Chargesheet Filed</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Incident Date</label>
                  <input
                    required
                    type="date"
                    value={form.incidentDate}
                    onChange={(e) => setForm({ ...form, incidentDate: e.target.value })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Location</label>
                  <input
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Assigned Officer</label>
                  <input
                    required
                    value={form.assignedOfficer}
                    onChange={(e) => setForm({ ...form, assignedOfficer: e.target.value })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Penal Section</label>
                  <input
                    value={form.penalSection}
                    onChange={(e) => setForm({ ...form, penalSection: e.target.value })}
                    placeholder="IPC 379 / IT Act 66D"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Suspect Information</label>
                  <input
                    value={form.suspectInfo}
                    onChange={(e) => setForm({ ...form, suspectInfo: e.target.value })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Case Summary</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer"
                >
                  {editingId !== null ? 'Save Changes' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
