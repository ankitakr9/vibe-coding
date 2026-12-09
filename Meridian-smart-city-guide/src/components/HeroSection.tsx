import { Search, SlidersHorizontal } from 'lucide-react';
import { HERO_SKYLINE_IMAGE } from '../data/starterPlaces';
import { PlaceCategory } from '../types/cityGuide';

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedCity: string;
  onCityChange: (city: string) => void;
  selectedCategory: 'all' | PlaceCategory;
  onCategoryChange: (cat: 'all' | PlaceCategory) => void;
  availableCities: string[];
  counts: {
    total: number;
    hotels: number;
    restaurants: number;
    attractions: number;
    cities: number;
  };
  onJumpToResults: () => void;
}

export function HeroSection({
  searchQuery,
  onSearchChange,
  selectedCity,
  onCityChange,
  selectedCategory,
  onCategoryChange,
  availableCities,
  counts,
  onJumpToResults,
}: HeroSectionProps) {
  return (
    <section className="border-b border-[#E4E2DC] bg-[#F8F7F4]">
      <div className="max-w-[1240px] mx-auto px-6 pt-10 pb-12">
        {/* 2-Column Editorial Split with equal-height alignment */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-mono tracking-wider text-[#5C5A54] mb-4">
                Smart City Guide · Hotels, Dining & Cultural Landmarks
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#141413] leading-[1.1] mb-5">
                Navigate the world’s most livable cities with curatorial clarity
              </h1>
              <p className="text-base text-[#5C5A54] leading-relaxed max-w-[54ch] mb-8">
                Search verified hotels, neighborhood dining rooms, and architectural landmarks by
                city or district. Save personal itineraries and contribute field notes from your
                travels.
              </p>
            </div>

            {/* Integrated Search & Location Control Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onJumpToResults();
              }}
              className="bg-white border border-[#DCD9D0] rounded-xl p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-7 relative">
                  <label htmlFor="hero-search" className="sr-only">
                    Search places, neighborhoods, or highlights
                  </label>
                  <Search
                    className="w-4 h-4 text-[#78756E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search hotel, district, cuisine, or landmark..."
                    className="w-full h-11 pl-10 pr-3.5 text-sm text-[#141413] bg-[#F8F7F4] border border-[#E4E2DC] rounded-lg placeholder:text-[#8A877F] focus:outline-none focus:border-[#1D3557] focus:bg-white transition-colors"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label htmlFor="hero-city" className="sr-only">
                    Filter by city
                  </label>
                  <select
                    id="hero-city"
                    value={selectedCity}
                    onChange={(e) => onCityChange(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm text-[#141413] bg-[#F8F7F4] border border-[#E4E2DC] rounded-lg focus:outline-none focus:border-[#1D3557] focus:bg-white transition-colors cursor-pointer"
                  >
                    <option value="all">All Cities ({counts.cities})</option>
                    {availableCities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div
                  role="group"
                  aria-label="Category filter"
                  className="inline-flex items-center gap-1 p-1 bg-[#F1EFEA] rounded-lg"
                >
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'hotel', label: 'Hotels' },
                      { id: 'restaurant', label: 'Restaurants' },
                      { id: 'attraction', label: 'Attractions' },
                    ] as const
                  ).map((tab) => {
                    const active = selectedCategory === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => onCategoryChange(tab.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-[#141413] shadow-xs'
                            : 'text-[#5C5A54] hover:text-[#141413]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Browse Guide</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Editorial Photography Anchor */}
          <div className="lg:col-span-6">
            <figure className="h-full min-h-[280px] lg:min-h-[380px] relative rounded-xl overflow-hidden bg-[#E5E2DA] border border-[#E4E2DC]">
              <img
                src={HERO_SKYLINE_IMAGE}
                alt="Golden-hour European waterfront city skyline with historic stone bridges and cultural pavilions"
                referrerPolicy="no-referrer"
                className="w-full h-full lg:h-full object-cover"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-5 pt-10 pb-4 text-white">
                <p className="text-xs font-mono text-white/80 mb-0.5">
                  Featured Waterfront · Zurich, Switzerland
                </p>
                <p className="font-serif text-base font-medium text-white">
                  Limmat Promenade, Seefeld Pavilions & Historic Guild Quarter
                </p>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Full-Width 4-Column Operational Index Strip Below Hero Split */}
        <div className="mt-8 pt-6 border-t border-[#E4E2DC] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-[#5C5A54] mb-1">Curated Places</p>
            <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
              {counts.total}
            </p>
            <p className="text-xs text-[#78756E] mt-0.5">
              Across {counts.cities} featured cities
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5C5A54] mb-1">Boutique Hotels</p>
            <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
              {counts.hotels}
            </p>
            <p className="text-xs text-[#78756E] mt-0.5">Verified stays & transit access</p>
          </div>
          <div>
            <p className="text-xs text-[#5C5A54] mb-1">Dining & Kitchens</p>
            <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
              {counts.restaurants}
            </p>
            <p className="text-xs text-[#78756E] mt-0.5">Regional brasseries & counters</p>
          </div>
          <div>
            <p className="text-xs text-[#5C5A54] mb-1">Cultural Attractions</p>
            <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
              {counts.attractions}
            </p>
            <p className="text-xs text-[#78756E] mt-0.5">Architecture, transit & parks</p>
          </div>
        </div>
      </div>
    </section>
  );
}
