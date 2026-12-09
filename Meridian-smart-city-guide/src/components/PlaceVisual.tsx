import { useState } from 'react';
import { CATEGORY_LABELS, Place } from '../types/cityGuide';
import { CITY_COORDINATES } from '../data/starterPlaces';

interface PlaceVisualProps {
  place: Pick<Place, 'name' | 'category' | 'city' | 'neighborhood' | 'imageUrl' | 'priceTier'>;
  aspectClass?: string;
  className?: string;
}

export function PlaceVisual({
  place,
  aspectClass = 'aspect-[4/3]',
  className = '',
}: PlaceVisualProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(place.imageUrl) && !failed;
  const cityMeta = CITY_COORDINATES[place.city];

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-[#ECEAE4] ${aspectClass} ${className}`}>
        <img
          src={place.imageUrl}
          alt={`${place.name} in ${place.neighborhood}, ${place.city}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#EFECE5] border-b border-[#E4E2DC] p-6 flex flex-col justify-between ${aspectClass} ${className}`}
    >
      {/* Subtle architectural compass grid */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14] text-[#1D3557]"
        viewBox="0 0 400 300"
        fill="none"
      >
        <line x1="0" y1="75" x2="400" y2="75" stroke="currentColor" strokeWidth="1" />
        <line x1="0" y1="225" x2="400" y2="225" stroke="currentColor" strokeWidth="1" />
        <line x1="120" y1="0" x2="120" y2="300" stroke="currentColor" strokeWidth="1" />
        <line x1="280" y1="0" x2="280" y2="300" stroke="currentColor" strokeWidth="1" />
        <circle cx="280" cy="150" r="76" stroke="currentColor" strokeWidth="1" />
        <circle cx="280" cy="150" r="42" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
        <path d="M280 56 V244 M186 150 H374" stroke="currentColor" strokeWidth="0.75" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-xs font-mono text-[#5C5A54]">
        <span>{CATEGORY_LABELS[place.category]} Dossier</span>
        <span className="tabular-nums">{place.priceTier}</span>
      </div>

      <div className="relative z-10 my-auto py-3">
        <p className="text-xs font-mono text-[#1D3557] mb-1.5">
          {place.city} · {place.neighborhood}
        </p>
        <p className="font-serif text-2xl font-medium text-[#141413] leading-snug max-w-[18ch]">
          {place.name}
        </p>
      </div>

      <div className="relative z-10 flex items-center justify-between pt-3 border-t border-[#D8D4CA] text-[11px] font-mono text-[#5C5A54]">
        <span>{cityMeta?.country ?? 'City Directory'}</span>
        <span className="tabular-nums">{cityMeta?.coords ?? 'Verified Listing'}</span>
      </div>
    </div>
  );
}
