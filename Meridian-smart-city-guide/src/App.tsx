import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Bookmark, BookmarkCheck, RotateCcw } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ActiveView, Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PlaceVisual } from './components/PlaceVisual';
import { PlaceDetailModal } from './components/PlaceDetailModal';
import { CitiesView } from './components/CitiesView';
import { SavedView } from './components/SavedView';
import { ProfileModal } from './components/ProfileModal';
import { AdminConsole } from './components/AdminConsole';
import { STARTER_PLACES } from './data/starterPlaces';
import {
  listPublishedPlaces,
  listSavedPlaces,
  removeSavedPlace,
  savePlaceToItinerary,
} from './services/cityGuideService';
import {
  CATEGORY_LABELS,
  Place,
  PlaceCategory,
  PriceTier,
  SavedPlace,
} from './types/cityGuide';

type SortOption = 'featured' | 'rating' | 'price-asc' | 'name';

const PRICE_ORDER: Record<PriceTier, number> = {
  $: 1,
  $$: 2,
  $$$: 3,
  $$$$: 4,
};

function SmartCityGuideApp() {
  const { user, authReady, needsProfileSetup, dismissProfileSetup, authError } = useAuth();

  const [activeView, setActiveView] = useState<ActiveView>('explore');
  const [places, setPlaces] = useState<Place[]>(STARTER_PLACES);
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [usingStarterPreview, setUsingStarterPreview] = useState(true);

  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | PlaceCategory>('all');
  const [selectedPrice, setSelectedPrice] = useState<'all' | PriceTier>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const directoryRef = useRef<HTMLDivElement | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadCatalog = useCallback(async () => {
    setLoadingPlaces(true);
    try {
      const livePlaces = await listPublishedPlaces();
      if (livePlaces.length > 0) {
        setPlaces(livePlaces);
        setUsingStarterPreview(false);
      } else {
        setPlaces(STARTER_PLACES);
        setUsingStarterPreview(true);
      }
    } catch {
      setPlaces(STARTER_PLACES);
      setUsingStarterPreview(true);
    } finally {
      setLoadingPlaces(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!authReady || !user) {
      setSavedPlaces([]);
      return;
    }
    let cancelled = false;
    setLoadingSaved(true);
    listSavedPlaces(user.uid)
      .then((items) => {
        if (!cancelled) setSavedPlaces(items);
      })
      .catch(() => {
        if (!cancelled) setSavedPlaces([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSaved(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    if (needsProfileSetup) {
      setProfileModalOpen(true);
    }
  }, [needsProfileSetup]);

  const availableCities = useMemo(() => {
    return Array.from(new Set(places.map((p) => p.city))).sort((a, b) => a.localeCompare(b));
  }, [places]);

  const counts = useMemo(
    () => ({
      total: places.length,
      hotels: places.filter((p) => p.category === 'hotel').length,
      restaurants: places.filter((p) => p.category === 'restaurant').length,
      attractions: places.filter((p) => p.category === 'attraction').length,
      cities: availableCities.length,
    }),
    [places, availableCities]
  );

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = places.filter((place) => {
      if (selectedCity !== 'all' && place.city !== selectedCity) return false;
      if (selectedCategory !== 'all' && place.category !== selectedCategory) return false;
      if (selectedPrice !== 'all' && place.priceTier !== selectedPrice) return false;
      if (!q) return true;
      return (
        place.name.toLowerCase().includes(q) ||
        place.city.toLowerCase().includes(q) ||
        place.neighborhood.toLowerCase().includes(q) ||
        place.summary.toLowerCase().includes(q) ||
        place.highlights.some((h) => h.toLowerCase().includes(q))
      );
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'price-asc') return PRICE_ORDER[a.priceTier] - PRICE_ORDER[b.priceTier];
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.rating - a.rating;
    });
  }, [places, searchQuery, selectedCity, selectedCategory, selectedPrice, sortBy]);

  const savedByPlaceId = useMemo(() => {
    const map = new Map<string, SavedPlace>();
    for (const s of savedPlaces) {
      map.set(s.placeId, s);
    }
    return map;
  }, [savedPlaces]);

  const handleSavePlace = async (place: Place, note: string) => {
    if (!user) return;
    const existsAlready = savedByPlaceId.has(place.id);
    const saved = await savePlaceToItinerary(user.uid, place, note, existsAlready);
    setSavedPlaces((prev) => {
      const rest = prev.filter((item) => item.placeId !== place.id);
      return [saved, ...rest];
    });
  };

  const handleRemoveSaved = async (placeId: string) => {
    if (!user) return;
    await removeSavedPlace(user.uid, placeId);
    setSavedPlaces((prev) => prev.filter((item) => item.placeId !== placeId));
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCity('all');
    setSelectedCategory('all');
    setSelectedPrice('all');
    setSortBy('featured');
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCity !== 'all' ||
    selectedCategory !== 'all' ||
    selectedPrice !== 'all';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#141413]">
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenProfile={() => setProfileModalOpen(true)}
      />

      {authError && (
        <div className="bg-[#FEF2F2] border-b border-[#FECACA] px-6 py-2.5 text-center text-xs text-[#9A3412]">
          {authError}
        </div>
      )}

      <main className="flex-1">
        {activeView === 'explore' && (
          <>
            <HeroSection
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCity={selectedCity}
              onCityChange={setSelectedCity}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              availableCities={availableCities}
              counts={counts}
              onJumpToResults={() => {
                directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />

            {/* Directory Listing Section */}
            <section
              ref={directoryRef}
              className="max-w-[1240px] mx-auto px-6 py-12"
              aria-label="City directory listings"
            >
              {/* Directory Control Strip */}
              <div className="flex flex-wrap items-end justify-between gap-4 pb-6 mb-8 border-b border-[#E4E2DC]">
                <div>
                  <p className="text-xs font-mono text-[#5C5A54] mb-1">
                    {selectedCity === 'all' ? 'All Destinations' : selectedCity} ·{' '}
                    {selectedCategory === 'all'
                      ? 'Hotels, Dining & Attractions'
                      : `${CATEGORY_LABELS[selectedCategory]}s`}
                  </p>
                  <h2 className="font-serif text-3xl font-medium text-[#141413]">
                    Curated City Directory
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label htmlFor="price-filter" className="text-xs text-[#5C5A54]">
                      Price
                    </label>
                    <select
                      id="price-filter"
                      value={selectedPrice}
                      onChange={(e) => setSelectedPrice(e.target.value as 'all' | PriceTier)}
                      className="h-9 px-3 text-xs font-mono bg-white border border-[#DCD9D0] rounded-lg text-[#141413] focus:outline-none focus:border-[#1D3557] cursor-pointer"
                    >
                      <option value="all">Any</option>
                      <option value="$">$</option>
                      <option value="$$">$$</option>
                      <option value="$$$">$$$</option>
                      <option value="$$$$">$$$$</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor="sort-filter" className="text-xs text-[#5C5A54]">
                      Sort
                    </label>
                    <select
                      id="sort-filter"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="h-9 px-3 text-xs bg-white border border-[#DCD9D0] rounded-lg text-[#141413] focus:outline-none focus:border-[#1D3557] cursor-pointer"
                    >
                      <option value="featured">Featured First</option>
                      <option value="rating">Highest Rated</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="name">Alphabetical</option>
                    </select>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#1D3557] bg-white border border-[#DCD9D0] rounded-lg hover:border-[#1D3557] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  )}

                  <span className="text-xs font-mono text-[#5C5A54] tabular-nums pl-1">
                    {filteredPlaces.length}{' '}
                    {filteredPlaces.length === 1 ? 'Listing' : 'Listings'}
                  </span>
                </div>
              </div>

              {/* Cards Grid */}
              {loadingPlaces ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {[1, 2, 3, 4, 5, 6].map((idx) => (
                    <div
                      key={idx}
                      className="bg-white border border-[#E4E2DC] rounded-xl overflow-hidden"
                    >
                      <div className="aspect-[4/3] bg-[#EAE7DF] animate-pulse" />
                      <div className="p-6 space-y-3">
                        <div className="h-3 w-36 bg-[#EAE7DF] rounded animate-pulse" />
                        <div className="h-6 w-48 bg-[#EAE7DF] rounded animate-pulse" />
                        <div className="h-12 w-full bg-[#F2F0EA] rounded animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredPlaces.length === 0 ? (
                <div className="bg-white border border-[#E4E2DC] rounded-xl p-12 text-center max-w-xl mx-auto">
                  <h3 className="font-serif text-2xl font-medium text-[#141413] mb-2">
                    No matching places found
                  </h3>
                  <p className="text-sm text-[#5C5A54] mb-6">
                    Adjust your search term, city selection, or category filter to view more
                    curated recommendations.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2.5 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {filteredPlaces.map((place) => {
                    const isSaved = savedByPlaceId.has(place.id);
                    return (
                      <article
                        key={place.id}
                        className="group bg-white border border-[#E4E2DC] rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#BDB8AC]"
                      >
                        <div
                          onClick={() => setSelectedPlace(place)}
                          className="cursor-pointer"
                        >
                          <PlaceVisual place={place} aspectClass="aspect-[4/3]" />

                          <div className="p-6">
                            {/* Zero-Pill Unboxed Metadata Kicker */}
                            <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#5C5A54] mb-2">
                              <span className="truncate">
                                {CATEGORY_LABELS[place.category]} · {place.city} ·{' '}
                                {place.neighborhood}
                              </span>
                              <span className="tabular-nums shrink-0 text-[#141413]">
                                {place.rating.toFixed(1)}
                              </span>
                            </div>

                            <h3 className="font-serif text-xl font-medium text-[#141413] group-hover:text-[#1D3557] transition-colors mb-2 leading-snug">
                              {place.name}
                            </h3>

                            <p className="text-sm text-[#5C5A54] leading-relaxed line-clamp-3">
                              {place.summary}
                            </p>
                          </div>
                        </div>

                        <div className="px-6 pb-5 pt-3 border-t border-[#F0EEE8] flex items-center justify-between gap-3">
                          <span className="text-xs font-mono text-[#78756E] tabular-nums truncate">
                            {place.priceTier} · {place.hours}
                          </span>

                          <div className="flex items-center gap-2 shrink-0">
                            {isSaved && (
                              <BookmarkCheck
                                className="w-4 h-4 text-[#1D3557]"
                                aria-label="Saved in itinerary"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedPlace(place)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D3557] hover:underline whitespace-nowrap cursor-pointer"
                            >
                              <span>Read Dossier</span>
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {usingStarterPreview && (
                <div className="mt-10 pt-6 border-t border-[#E4E2DC] flex flex-wrap items-center justify-between gap-4 text-xs text-[#5C5A54]">
                  <p>
                    Displaying the curated starter city collection. Administrators can publish
                    these entries to Firestore or add custom city listings from the Admin tab.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveView('admin')}
                    className="font-medium text-[#1D3557] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Open Admin Console
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {activeView === 'cities' && (
          <CitiesView
            places={places}
            onSelectCity={(city) => {
              setSelectedCity(city);
              setSelectedCategory('all');
              setActiveView('explore');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'saved' && (
          <SavedView
            savedPlaces={savedPlaces}
            allPlaces={places}
            loading={loadingSaved}
            onInspectPlace={(place) => setSelectedPlace(place)}
            onRemoveSaved={handleRemoveSaved}
            onGoExplore={() => setActiveView('explore')}
          />
        )}

        {activeView === 'admin' && (
          <AdminConsole onCatalogUpdated={loadCatalog} onNotify={notify} />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E4E2DC] bg-[#F8F7F4] mt-16">
        <div className="max-w-[1240px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C5A54]">
          <div className="flex items-center gap-3">
            <span className="font-serif text-base font-semibold text-[#141413]">Meridian</span>
            <span aria-hidden="true">·</span>
            <span>Smart City Guide for Hotels, Dining & Cultural Landmarks</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveView('explore')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => setActiveView('cities')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Cities
            </button>
            <button
              type="button"
              onClick={() => setActiveView('saved')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Saved
            </button>
            <button
              type="button"
              onClick={() => setActiveView('admin')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>
      </footer>

      {/* Place Detail Modal */}
      <PlaceDetailModal
        place={selectedPlace}
        savedEntry={selectedPlace ? savedByPlaceId.get(selectedPlace.id) : undefined}
        onClose={() => setSelectedPlace(null)}
        onSavePlace={handleSavePlace}
        onRemoveSaved={handleRemoveSaved}
        onNotify={notify}
      />

      {/* Traveler Registration & Account Modal */}
      <ProfileModal
        open={profileModalOpen}
        onClose={() => {
          setProfileModalOpen(false);
          dismissProfileSetup();
        }}
        onNotify={notify}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-[#141413] text-white text-sm px-4 py-3 rounded-lg shadow-lg max-w-sm"
        >
          <Bookmark className="w-4 h-4 text-[#93C5FD] shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SmartCityGuideApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
