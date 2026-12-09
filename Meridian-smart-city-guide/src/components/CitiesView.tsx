import { ArrowRight } from 'lucide-react';
import { Place } from '../types/cityGuide';
import { CITY_COORDINATES } from '../data/starterPlaces';

interface CitiesViewProps {
  places: Place[];
  onSelectCity: (city: string) => void;
}

export function CitiesView({ places, onSelectCity }: CitiesViewProps) {
  const cityMap = new Map<
    string,
    {
      city: string;
      total: number;
      hotels: number;
      restaurants: number;
      attractions: number;
      neighborhoods: Set<string>;
      coverImage: string;
    }
  >();

  for (const place of places) {
    if (place.status !== 'published') continue;
    const existing = cityMap.get(place.city) ?? {
      city: place.city,
      total: 0,
      hotels: 0,
      restaurants: 0,
      attractions: 0,
      neighborhoods: new Set<string>(),
      coverImage: '',
    };
    existing.total += 1;
    if (place.category === 'hotel') existing.hotels += 1;
    if (place.category === 'restaurant') existing.restaurants += 1;
    if (place.category === 'attraction') existing.attractions += 1;
    existing.neighborhoods.add(place.neighborhood);
    if (!existing.coverImage && place.imageUrl) {
      existing.coverImage = place.imageUrl;
    }
    cityMap.set(place.city, existing);
  }

  const cities = Array.from(cityMap.values()).sort((a, b) => b.total - a.total);

  return (
    <section className="max-w-[1240px] mx-auto px-6 py-12">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-mono text-[#5C5A54] mb-2">City Dossiers</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#141413] mb-3">
          Explore by destination
        </h1>
        <p className="text-sm sm:text-base text-[#5C5A54] leading-relaxed">
          Select any city in the directory to filter hotels, neighborhood restaurants, and
          architectural attractions curated for walkers and civic travelers.
        </p>
      </div>

      {cities.length === 0 ? (
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-10 text-center">
          <p className="text-sm text-[#5C5A54]">No published cities available yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {cities.map((entry, idx) => {
            const meta = CITY_COORDINATES[entry.city];
            return (
              <article
                key={entry.city}
                className="group bg-white border border-[#E4E2DC] rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#BDB8AC]"
              >
                <div>
                  {entry.coverImage ? (
                    <div className="aspect-[16/9] overflow-hidden bg-[#ECEAE4]">
                      <img
                        src={entry.coverImage}
                        alt={`${entry.city} city guide dossier`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[16/9] bg-[#EFECE5] border-b border-[#E4E2DC] p-6 flex items-end">
                      <span className="font-serif text-3xl text-[#1D3557]">{entry.city}</span>
                    </div>
                  )}

                  <div className="p-6">
                    <div className="flex items-center justify-between text-xs font-mono text-[#5C5A54] mb-2">
                      <span>
                        0{idx + 1}. {meta?.country ?? 'Featured Destination'}
                      </span>
                      <span className="tabular-nums">{meta?.coords ?? ''}</span>
                    </div>
                    <h2 className="font-serif text-2xl font-medium text-[#141413] mb-2">
                      {entry.city}
                    </h2>
                    <p className="text-sm text-[#5C5A54] leading-relaxed mb-5">
                      {meta?.tagline ??
                        `Curated guide spanning ${Array.from(entry.neighborhoods).join(', ')}.`}
                    </p>

                    <div className="grid grid-cols-3 gap-4 py-3 border-y border-[#ECEAE4] text-xs">
                      <div>
                        <span className="text-[#78756E] block">Hotels</span>
                        <span className="font-mono text-base font-medium text-[#141413] tabular-nums">
                          {entry.hotels}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#78756E] block">Restaurants</span>
                        <span className="font-mono text-base font-medium text-[#141413] tabular-nums">
                          {entry.restaurants}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#78756E] block">Attractions</span>
                        <span className="font-mono text-base font-medium text-[#141413] tabular-nums">
                          {entry.attractions}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <button
                    type="button"
                    onClick={() => onSelectCity(entry.city)}
                    className="w-full inline-flex items-center justify-between px-4 py-2.5 text-sm font-medium text-[#141413] bg-[#F8F7F4] border border-[#DCD9D0] rounded-lg hover:bg-[#1D3557] hover:text-white hover:border-[#1D3557] transition-colors cursor-pointer"
                  >
                    <span>Open {entry.city} Guide</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
