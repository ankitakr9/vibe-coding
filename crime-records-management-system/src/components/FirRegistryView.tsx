import { useState, FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { CaseStatus, CrimeRecord, FirRecord } from '../types';
import { formatEnumLabel, getStatusTextClass } from '../seedData';

interface FirRegistryViewProps {
  firs: FirRecord[];
  crimes: CrimeRecord[];
  onCreate: (fir: Omit<FirRecord, 'id'>) => void;
  onDelete: (id: number) => void;
}

export function FirRegistryView({ firs, crimes, onCreate, onDelete }: FirRegistryViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const unlinkedCrimes = crimes.filter((c) => !firs.some((f) => f.crimeRecordId === c.id));

  const [firNumber, setFirNumber] = useState('');
  const [crimeRecordId, setCrimeRecordId] = useState<string>('');
  const [policeStation, setPoliceStation] = useState('Harbor Central Police Station');
  const [filedByName, setFiledByName] = useState('');
  const [officerInCharge, setOfficerInCharge] = useState('Insp. Rajesh Kulkarni');
  const [filedDate, setFiledDate] = useState('2026-12-29');
  const [summary, setSummary] = useState('');

  function openModal() {
    const nextNum = String(882 + firs.length).padStart(4, '0');
    setFirNumber(`FIR-2026-${nextNum}`);
    setCrimeRecordId(unlinkedCrimes[0] ? String(unlinkedCrimes[0].id) : '');
    setFiledByName('');
    setSummary('');
    setFormError('');
    setModalOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const linked = crimes.find((c) => c.id === Number(crimeRecordId));
    if (!linked) {
      setFormError('Select a crime record that does not already have an FIR.');
      return;
    }
    if (firs.some((f) => f.firNumber.toLowerCase() === firNumber.trim().toLowerCase())) {
      setFormError('FIR number already exists.');
      return;
    }
    onCreate({
      firNumber: firNumber.trim().toUpperCase(),
      crimeRecordId: linked.id,
      caseId: linked.caseId,
      policeStation: policeStation.trim(),
      filedByName: filedByName.trim(),
      officerInCharge: officerInCharge.trim(),
      filedDate,
      status: linked.status as CaseStatus,
      summary: summary.trim(),
    });
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">FIR Registry</h1>
          <p className="mt-1 text-sm text-slate-600">
            First Information Reports linked one-to-one with crime records via <span className="font-mono text-xs text-slate-800">crime_record_id</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={openModal}
          disabled={unlinkedCrimes.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Register FIR
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <th className="px-4 py-3">FIR Number</th>
              <th className="px-4 py-3">Case ID</th>
              <th className="px-4 py-3">Police Station &amp; Summary</th>
              <th className="px-4 py-3">Complainant</th>
              <th className="px-4 py-3">Officer</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Filed Date</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {firs.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                  No FIRs registered yet.
                </td>
              </tr>
            ) : (
              firs.map((fir) => (
                <tr key={fir.id} className="transition-colors hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                    {fir.firNumber}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {fir.caseId}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{fir.policeStation}</div>
                    <div className="line-clamp-1 max-w-sm text-xs text-slate-500">{fir.summary}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{fir.filedByName}</td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{fir.officerInCharge}</td>
                  <td className={`px-4 py-3 text-xs whitespace-nowrap ${getStatusTextClass(fir.status)}`}>
                    {formatEnumLabel(fir.status)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {fir.filedDate}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onDelete(fir.id)}
                      aria-label={`Delete ${fir.firNumber}`}
                      className="rounded p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">Register Official FIR</h2>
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">FIR Number</label>
                  <input
                    required
                    value={firNumber}
                    onChange={(e) => setFirNumber(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Filed Date</label>
                  <input
                    required
                    type="date"
                    value={filedDate}
                    onChange={(e) => setFiledDate(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Linked Crime Record</label>
                <select
                  required
                  value={crimeRecordId}
                  onChange={(e) => setCrimeRecordId(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {unlinkedCrimes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.caseId} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Police Station</label>
                <input
                  required
                  value={policeStation}
                  onChange={(e) => setPoliceStation(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Filed By (Complainant)</label>
                  <input
                    required
                    value={filedByName}
                    onChange={(e) => setFiledByName(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Officer In Charge</label>
                  <input
                    required
                    value={officerInCharge}
                    onChange={(e) => setOfficerInCharge(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Official Summary</label>
                <textarea
                  required
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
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
                  Register FIR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
