import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  MapPin,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  isSafeExternalUrl,
  Place,
  Review,
  SavedPlace,
  SCHEMA_LIMITS,
} from '../types/cityGuide';
import { PlaceVisual } from './PlaceVisual';
import { useAuth } from '../contexts/AuthContext';
import {
  createReview,
  deleteReview,
  listPlaceReviews,
} from '../services/cityGuideService';

interface PlaceDetailModalProps {
  place: Place | null;
  savedEntry?: SavedPlace;
  onClose: () => void;
  onSavePlace: (place: Place, note: string) => Promise<void>;
  onRemoveSaved: (placeId: string) => Promise<void>;
  onNotify: (message: string) => void;
}

export function PlaceDetailModal({
  place,
  savedEntry,
  onClose,
  onSavePlace,
  onRemoveSaved,
  onNotify,
}: PlaceDetailModalProps) {
  const { user, profile, isAdmin, signInWithGoogle } = useAuth();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const [note, setNote] = useState(savedEntry?.note ?? '');
  const [savingBookmark, setSavingBookmark] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 7));
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    setNote(savedEntry?.note ?? '');
  }, [savedEntry, place?.id]);

  useEffect(() => {
    if (!place) return;
    if (place.isPreviewOnly) {
      setReviews([]);
      return;
    }

    let cancelled = false;
    setLoadingReviews(true);
    listPlaceReviews(place.id)
      .then((items) => {
        if (!cancelled) setReviews(items);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingReviews(false);
      });

    return () => {
      cancelled = true;
    };
  }, [place]);

  useEffect(() => {
    if (!place) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [place, onClose]);

  if (!place) return null;

  const isSaved = Boolean(savedEntry);
  const safeWebsite = isSafeExternalUrl(place.website) ? place.website : '';

  const handleBookmarkSubmit = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (place.isPreviewOnly) {
      onNotify('Publish the starter catalog from the Admin tab first to bookmark this entry.');
      return;
    }
    setSavingBookmark(true);
    try {
      await onSavePlace(place, note);
      onNotify(isSaved ? 'Itinerary note updated.' : `Saved ${place.name} to your itinerary.`);
    } catch {
      onNotify('Unable to save this place right now.');
    } finally {
      setSavingBookmark(false);
    }
  };

  const handleRemoveBookmark = async () => {
    setSavingBookmark(true);
    try {
      await onRemoveSaved(place.id);
      setNote('');
      onNotify(`Removed ${place.name} from saved places.`);
    } catch {
      onNotify('Unable to remove bookmark right now.');
    } finally {
      setSavingBookmark(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (place.isPreviewOnly) {
      setReviewError('Publish the starter catalog in the Admin tab before posting live reviews.');
      return;
    }
    setReviewError(null);
    const trimmed = reviewComment.trim();
    if (trimmed.length < SCHEMA_LIMITS.reviewComment.min) {
      setReviewError(`Please enter at least ${SCHEMA_LIMITS.reviewComment.min} characters.`);
      return;
    }

    setSubmittingReview(true);
    try {
      const created = await createReview({
        placeId: place.id,
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || 'Traveler',
        rating: reviewRating,
        comment: trimmed,
        visitDate,
      });
      setReviews((prev) => [created, ...prev]);
      setReviewComment('');
      onNotify('Your traveler note has been published.');
    } catch (err: unknown) {
      setReviewError(err instanceof Error ? err.message : 'Unable to post review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await deleteReview(place.id, reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      onNotify('Review removed.');
    } catch {
      onNotify('Unable to delete review.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white border border-[#DCD9D0] rounded-xl shadow-2xl">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close place details"
          className="absolute top-4 right-4 z-20 inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/95 text-[#141413] border border-[#DCD9D0] hover:bg-[#F8F7F4] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Visual Header */}
        <PlaceVisual place={place} aspectClass="aspect-[16/8]" />

        <div className="p-6 sm:p-10">
          {/* Clean Unboxed Metadata Kicker */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5C5A54] mb-3">
            <span>{CATEGORY_LABELS[place.category]}</span>
            <span aria-hidden="true">·</span>
            <span>{place.city}</span>
            <span aria-hidden="true">·</span>
            <span>{place.neighborhood}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{place.priceTier}</span>
          </div>

          <h2
            id="place-detail-title"
            className="font-serif text-3xl sm:text-4xl font-medium text-[#141413] leading-tight mb-4"
          >
            {place.name}
          </h2>

          {/* Operational Utility Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-[#E4E2DC] mb-8 text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#1D3557] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#78756E]">Address</p>
                <p className="text-[#141413] font-medium">{place.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#1D3557] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#78756E]">Schedule & Hours</p>
                <p className="text-[#141413] font-medium tabular-nums">{place.hours}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Star className="w-4 h-4 text-[#1D3557] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#78756E]">Editorial Rating</p>
                <p className="text-[#141413] font-mono font-medium tabular-nums">
                  {place.rating.toFixed(1)} / 5.0
                </p>
              </div>
            </div>
          </div>

          {/* 2-Column Editorial Content & Itinerary Save Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h3 className="font-serif text-xl font-medium text-[#141413] mb-3">
                  Overview
                </h3>
                <p className="text-[15px] text-[#353430] leading-[1.75]">{place.description}</p>
              </div>

              {place.highlights.length > 0 && (
                <div>
                  <h3 className="font-serif text-lg font-medium text-[#141413] mb-3">
                    Key Highlights
                  </h3>
                  <ul className="space-y-2 border-t border-[#E4E2DC] pt-3">
                    {place.highlights.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="flex items-baseline gap-3 text-sm text-[#353430]"
                      >
                        <span className="font-mono text-xs text-[#78756E] tabular-nums">
                          0{idx + 1}
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {safeWebsite && (
                <div className="pt-2">
                  <a
                    href={safeWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#1D3557] hover:underline"
                  >
                    <span>Visit Official City Information</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            {/* Personal Itinerary Save Box */}
            <div className="lg:col-span-5">
              <div className="bg-[#F8F7F4] border border-[#E4E2DC] rounded-xl p-5">
                <h3 className="font-serif text-lg font-medium text-[#141413] mb-1">
                  Personal Itinerary
                </h3>
                <p className="text-xs text-[#5C5A54] mb-4">
                  Save this {CATEGORY_LABELS[place.category].toLowerCase()} with a private trip
                  reminder.
                </p>

                <label htmlFor="itinerary-note" className="block text-xs font-medium text-[#353430] mb-1.5">
                  Personal Note (optional)
                </label>
                <textarea
                  id="itinerary-note"
                  rows={3}
                  maxLength={SCHEMA_LIMITS.savedNoteMax}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Book courtyard table for Friday sunset..."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD9D0] rounded-lg text-[#141413] placeholder:text-[#8A877F] focus:outline-none focus:border-[#1D3557] mb-3"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingBookmark}
                    onClick={() => void handleBookmarkSubmit()}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                        <span>Update Saved Note</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-4 h-4" aria-hidden="true" />
                        <span>{user ? 'Save to Itinerary' : 'Sign In to Save'}</span>
                      </>
                    )}
                  </button>

                  {isSaved && (
                    <button
                      type="button"
                      disabled={savingBookmark}
                      onClick={() => void handleRemoveBookmark()}
                      aria-label="Remove from saved itinerary"
                      className="px-3 py-2.5 text-sm text-[#9A3412] bg-white border border-[#DCD9D0] rounded-lg hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Traveler Field Notes / Reviews Section */}
          <div className="border-t border-[#E4E2DC] pt-8">
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <div>
                <h3 className="font-serif text-2xl font-medium text-[#141413]">
                  Traveler Field Notes
                </h3>
                <p className="text-xs text-[#5C5A54] mt-1">
                  Verified observations from registered travelers
                </p>
              </div>
              <span className="text-xs font-mono text-[#5C5A54] tabular-nums">
                {reviews.length} {reviews.length === 1 ? 'Note' : 'Notes'}
              </span>
            </div>

            {/* Submit Review Form */}
            {user ? (
              <form
                onSubmit={(e) => void handleReviewSubmit(e)}
                className="bg-[#F8F7F4] border border-[#E4E2DC] rounded-xl p-5 mb-6"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                  <div>
                    <label
                      htmlFor="review-rating"
                      className="block text-xs font-medium text-[#353430] mb-1"
                    >
                      Rating
                    </label>
                    <select
                      id="review-rating"
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#DCD9D0] rounded-lg text-[#141413] focus:outline-none focus:border-[#1D3557]"
                    >
                      <option value={5}>5.0 — Exceptional</option>
                      <option value={4}>4.0 — Recommended</option>
                      <option value={3}>3.0 — Solid Choice</option>
                      <option value={2}>2.0 — Below Expectations</option>
                      <option value={1}>1.0 — Avoid</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="review-date"
                      className="block text-xs font-medium text-[#353430] mb-1"
                    >
                      Month Visited
                    </label>
                    <input
                      id="review-date"
                      type="month"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#DCD9D0] rounded-lg text-[#141413] font-mono tabular-nums focus:outline-none focus:border-[#1D3557]"
                    />
                  </div>
                </div>

                <label
                  htmlFor="review-comment"
                  className="block text-xs font-medium text-[#353430] mb-1"
                >
                  Your Field Note
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  maxLength={SCHEMA_LIMITS.reviewComment.max}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share architecture details, best times to visit, or service impressions..."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD9D0] rounded-lg text-[#141413] placeholder:text-[#8A877F] focus:outline-none focus:border-[#1D3557] mb-3"
                />

                {reviewError && (
                  <p className="text-xs text-[#9A3412] mb-3" role="alert">
                    {reviewError}
                  </p>
                )}

                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-[#78756E]">
                    Posting as {profile?.displayName || user.displayName || 'Traveler'}
                  </span>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submittingReview ? 'Publishing...' : 'Publish Note'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="bg-[#F8F7F4] border border-[#E4E2DC] rounded-xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-[#5C5A54]">
                  Sign in with your account to share a verified traveler note on {place.name}.
                </p>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            )}

            {/* Reviews List */}
            {loadingReviews ? (
              <div className="space-y-3">
                <div className="h-20 bg-[#F4F2EC] rounded-lg animate-pulse" />
                <div className="h-20 bg-[#F4F2EC] rounded-lg animate-pulse" />
              </div>
            ) : reviews.length === 0 ? (
              <p className="text-sm text-[#78756E] py-4">
                No traveler notes published yet for this location.
              </p>
            ) : (
              <div className="divide-y divide-[#E4E2DC]">
                {reviews.map((rev) => {
                  const canDelete = Boolean(user && (user.uid === rev.authorId || isAdmin));
                  return (
                    <article key={rev.id} className="py-4">
                      <div className="flex items-center justify-between gap-4 mb-1.5">
                        <div className="flex items-center gap-2 text-xs text-[#5C5A54]">
                          <span className="font-semibold text-[#141413] text-sm">
                            {rev.authorName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {rev.rating.toFixed(1)} / 5.0
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">Visited {rev.visitDate}</span>
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteReview(rev.id)}
                            className="text-xs text-[#9A3412] hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-[#353430] leading-relaxed">{rev.comment}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
