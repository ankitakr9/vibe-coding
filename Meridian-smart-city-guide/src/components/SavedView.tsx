import { Bookmark, Trash2 } from 'lucide-react';
import { CATEGORY_LABELS, Place, SavedPlace } from '../types/cityGuide';
import { useAuth } from '../contexts/AuthContext';

interface SavedViewProps {
  savedPlaces: SavedPlace[];
  allPlaces: Place[];
  loading: boolean;
  onInspectPlace: (place: Place) => void;
  onRemoveSaved: (placeId: string) => Promise<void>;
  onGoExplore: () => void;
}

export function SavedView({
  savedPlaces,
  allPlaces,
  loading,
  onInspectPlace,
  onRemoveSaved,
  onGoExplore,
}: SavedViewProps) {
  const { user, signInWithGoogle } = useAuth();

  if (!user) {
    return (
      <section className="max-w-[1240px] mx-auto px-6 py-16">
        <div className="max-w-xl bg-white border border-[#E4E2DC] rounded-xl p-8 sm:p-10">
          <p className="text-xs font-mono text-[#5C5A54] mb-2">Traveler Account</p>
          <h1 className="font-serif text-3xl font-medium text-[#141413] mb-3">
            Save your personal city itinerary
          </h1>
          <p className="text-sm text-[#5C5A54] leading-relaxed mb-6">
            Sign in with your account to bookmark hotels, restaurants, and tourist attractions with
            private trip notes synced securely across sessions.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1240px] mx-auto px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8 pb-6 border-b border-[#E4E2DC]">
        <div>
          <p className="text-xs font-mono text-[#5C5A54] mb-2">Personal Itinerary</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#141413]">
            Saved Places
          </h1>
        </div>
        <p className="text-xs font-mono text-[#5C5A54] tabular-nums">
          {savedPlaces.length} {savedPlaces.length === 1 ? 'Place Saved' : 'Places Saved'}
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-24 bg-white border border-[#E4E2DC] rounded-xl animate-pulse" />
          <div className="h-24 bg-white border border-[#E4E2DC] rounded-xl animate-pulse" />
        </div>
      ) : savedPlaces.length === 0 ? (
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-10 max-w-2xl">
          <Bookmark className="w-6 h-6 text-[#1D3557] mb-3" aria-hidden="true" />
          <h2 className="font-serif text-2xl font-medium text-[#141413] mb-2">
            Your itinerary is currently empty
          </h2>
          <p className="text-sm text-[#5C5A54] leading-relaxed mb-6">
            Open any hotel, restaurant, or attraction from the guide to save it here alongside your
            own travel notes.
          </p>
          <button
            type="button"
            onClick={onGoExplore}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] transition-colors cursor-pointer"
          >
            Browse City Guide
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E4E2DC] rounded-xl divide-y divide-[#E4E2DC]">
          {savedPlaces.map((saved) => {
            const matchedPlace = allPlaces.find((p) => p.id === saved.placeId);
            return (
              <div
                key={saved.placeId}
                className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#5C5A54] mb-1">
                    <span>{CATEGORY_LABELS[saved.placeCategory]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{saved.placeCity}</span>
                  </div>
                  <h2 className="font-serif text-xl font-medium text-[#141413] truncate">
                    {saved.placeName}
                  </h2>
                  {saved.note ? (
                    <p className="text-sm text-[#5C5A54] mt-1.5 leading-relaxed">{saved.note}</p>
                  ) : (
                    <p className="text-xs text-[#8A877F] mt-1">No personal note added yet.</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {matchedPlace && (
                    <button
                      type="button"
                      onClick={() => onInspectPlace(matchedPlace)}
                      className="px-4 py-2 text-xs font-medium text-[#141413] bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg hover:border-[#1D3557] hover:text-[#1D3557] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      View Details
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onRemoveSaved(saved.placeId)}
                    aria-label={`Remove ${saved.placeName}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#9A3412] bg-white border border-[#DCD9D0] rounded-lg hover:bg-[#FEF2F2] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
