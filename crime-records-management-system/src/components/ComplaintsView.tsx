import { useState, FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { AppUser, Complaint, ComplaintStatus } from '../types';
import { formatEnumLabel, getStatusTextClass } from '../seedData';

interface ComplaintsViewProps {
  currentUser: AppUser;
  complaints: Complaint[];
  onSubmitComplaint: (data: {
    title: string;
    category: string;
    location: string;
    incidentDate: string;
    contactPhone: string;
    description: string;
  }) => void;
  onUpdateStatus: (id: number, status: ComplaintStatus, remarks: string) => void;
  onConvertToFir: (id: number) => void;
}

export function ComplaintsView({
  currentUser,
  complaints,
  onSubmitComplaint,
  onUpdateStatus,
  onConvertToFir,
}: ComplaintsViewProps) {
  const isAdmin = currentUser.role === 'ROLE_ADMIN';
  const visible = isAdmin
    ? complaints
    : complaints.filter((c) => c.submittedByEmail === currentUser.email);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Theft');
  const [location, setLocation] = useState('');
  const [incidentDate, setIncidentDate] = useState('2026-12-29');
  const [contactPhone, setContactPhone] = useState(currentUser.phone);
  const [description, setDescription] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmitComplaint({
      title: title.trim(),
      category,
      location: location.trim(),
      incidentDate,
      contactPhone: contactPhone.trim(),
      description: description.trim(),
    });
    setTitle('');
    setLocation('');
    setDescription('');
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {isAdmin ? 'Complaint Queue' : 'My Complaints'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Review citizen submissions, record remarks, or escalate directly to an official FIR.'
              : 'Submit new complaints and monitor review status with IDOR ownership protection.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          File Complaint
        </button>
      </div>

      <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {visible.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No complaints submitted yet.
          </div>
        ) : (
          visible.map((cmp) => (
            <div key={cmp.id} className="flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-medium text-slate-800">{cmp.complaintId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{cmp.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{cmp.incidentDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className={getStatusTextClass(cmp.status)}>{formatEnumLabel(cmp.status)}</span>
                </div>
                <h2 className="text-base font-semibold text-slate-900">{cmp.title}</h2>
                <p className="max-w-3xl text-sm text-slate-600">{cmp.description}</p>
                <div className="text-xs text-slate-500">
                  Location: {cmp.location} · Submitted by {cmp.submittedByName} ({cmp.contactPhone})
                </div>
                {cmp.adminRemarks && (
                  <div className="pt-1 text-xs text-slate-700">
                    <span className="font-medium">Officer Remarks:</span> {cmp.adminRemarks}
                  </div>
                )}
                {cmp.linkedFirNumber && (
                  <div className="text-xs text-emerald-700">
                    Escalated to official record: <span className="font-mono font-medium">{cmp.linkedFirNumber}</span>
                  </div>
                )}
              </div>

              {isAdmin && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {cmp.status !== 'CONVERTED_TO_FIR' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(cmp.id, 'UNDER_REVIEW', 'Under verification by division officer.')}
                        className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                      >
                        Mark Under Review
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(cmp.id, 'REJECTED', 'Insufficient grounds for formal registration.')}
                        className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap cursor-pointer"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => onConvertToFir(cmp.id)}
                        className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                      >
                        Convert to FIR
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">File a New Complaint</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Complaint Subject</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option>Theft</option>
                    <option>Property Damage</option>
                    <option>Cybercrime</option>
                    <option>Burglary</option>
                    <option>Harassment</option>
                    <option>Fraud</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Incident Date</label>
                  <input
                    required
                    type="date"
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Location</label>
                  <input
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Contact Phone</label>
                  <input
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Incident Description</label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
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
                  Submit Complaint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
