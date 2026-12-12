import { useMemo, useState } from 'react';
import { CheckCircle2, MessageSquareText, Star, X } from 'lucide-react';
import { respondToFeedback } from '../services/supplyChainService.ts';
import {
  FEEDBACK_CONDITIONS,
  formatTimestamp,
  SCHEMA_LIMITS,
  type Feedback,
  type FeedbackCondition,
} from '../types/supplyChain.ts';

interface AdminFeedbackViewProps {
  feedbackList: Feedback[];
  loading: boolean;
}

export function AdminFeedbackView({ feedbackList, loading }: AdminFeedbackViewProps) {
  const [resolutionFilter, setResolutionFilter] = useState<'All' | 'Open' | 'Resolved'>('All');
  const [conditionFilter, setConditionFilter] = useState<'All' | FeedbackCondition>('All');
  const [activeFeedback, setActiveFeedback] = useState<Feedback | null>(null);
  const [responseNote, setResponseNote] = useState('');
  const [markResolved, setMarkResolved] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return feedbackList.filter((item) => {
      if (resolutionFilter === 'Open' && item.resolved) return false;
      if (resolutionFilter === 'Resolved' && !item.resolved) return false;
      if (conditionFilter !== 'All' && item.condition !== conditionFilter) return false;
      return true;
    });
  }, [feedbackList, resolutionFilter, conditionFilter]);

  const openResponseModal = (fb: Feedback) => {
    setActiveFeedback(fb);
    setResponseNote(fb.adminResponse || '');
    setMarkResolved(true);
    setErrorMsg(null);
  };

  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFeedback) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await respondToFeedback(activeFeedback.id, responseNote, markResolved);
      setActiveFeedback(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save response.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Received-Goods Quality Feedback
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Audit buyer delivery inspections, log corrective actions, and close quality reports.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {(['All', 'Open', 'Resolved'] as const).map((state) => (
            <button
              key={state}
              type="button"
              onClick={() => setResolutionFilter(state)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                resolutionFilter === state
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {state}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['All', ...FEEDBACK_CONDITIONS] as const).map((cond) => (
            <button
              key={cond}
              type="button"
              onClick={() => setConditionFilter(cond)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                conditionFilter === cond
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {cond}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Ledger */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse h-32" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <MessageSquareText className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            No feedback records match
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            Once orders are marked Delivered and buyers submit their goods inspection reports,
            entries will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((fb) => (
            <article key={fb.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">{fb.orderNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{fb.buyerName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatTimestamp(fb.createdAt)}</span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-900 mt-1">
                    {fb.productName}
                  </h2>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-amber-700 tabular-nums">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    {fb.rating}/5
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      fb.condition === 'Intact'
                        ? 'text-emerald-700'
                        : fb.condition === 'Minor Packaging Wear'
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {fb.condition}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{fb.comment}</p>

              {fb.adminResponse && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm">
                  <div className="text-xs font-semibold text-slate-700 mb-1">Admin Resolution Note</div>
                  <p className="text-slate-700">{fb.adminResponse}</p>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                <div className="text-xs font-medium">
                  {fb.resolved ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Resolved
                    </span>
                  ) : (
                    <span className="text-amber-700">Awaiting Operations Review</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openResponseModal(fb)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 border border-blue-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  {fb.adminResponse ? 'Edit Response' : 'Respond & Resolve'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Respond Modal */}
      {activeFeedback && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="respond-feedback-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 id="respond-feedback-title" className="font-display text-lg font-bold text-slate-900">
                  Quality Follow-Up Response
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="font-mono">{activeFeedback.orderNumber}</span> · {activeFeedback.buyerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveFeedback(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitResponse} className="mt-5 space-y-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700">
                <div className="text-xs text-slate-500 mb-1">
                  Buyer Report ({activeFeedback.rating}/5 · {activeFeedback.condition})
                </div>
                {activeFeedback.comment}
              </div>

              <div>
                <label htmlFor="admin-resp" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Operations Note / Resolution Action
                </label>
                <textarea
                  id="admin-resp"
                  rows={4}
                  maxLength={SCHEMA_LIMITS.ADMIN_RESPONSE_MAX}
                  value={responseNote}
                  onChange={(e) => setResponseNote(e.target.value)}
                  placeholder="Document supplier notice, replacement shipment reference, or quality closure..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 resize-none"
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={markResolved}
                  onChange={(e) => setMarkResolved(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Mark inspection report as resolved</span>
              </label>

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                  {errorMsg}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveFeedback(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {saving ? 'Saving...' : 'Save Response'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
