import { useState } from 'react';
import { Boxes, Cpu, Gauge, HardHat, Settings, Wrench } from 'lucide-react';
import type { ProductCategory } from '../types/supplyChain.ts';

interface ProductThumbProps {
  imageUrl?: string;
  name: string;
  sku: string;
  category: ProductCategory;
  size?: 'sm' | 'md' | 'lg';
}

function CategoryGlyph({ category, className }: { category: ProductCategory; className?: string }) {
  switch (category) {
    case 'Hydraulics':
      return <Gauge className={className} />;
    case 'Motion & Drives':
      return <Settings className={className} />;
    case 'Automation':
      return <Cpu className={className} />;
    case 'Sensors':
      return <Gauge className={className} />;
    case 'Fasteners & Hardware':
      return <Wrench className={className} />;
    case 'Safety & PPE':
      return <HardHat className={className} />;
    default:
      return <Boxes className={className} />;
  }
}

export function ProductThumb({ imageUrl, name, sku, category, size = 'md' }: ProductThumbProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const containerSizes = {
    sm: 'w-11 h-11 rounded-md',
    md: 'w-full aspect-[4/3] rounded-lg',
    lg: 'w-28 h-21 rounded-lg',
  }[size];

  if (imageUrl && !imgFailed) {
    return (
      <div className={`${containerSizes} overflow-hidden bg-slate-100 border border-slate-200/80 shrink-0`}>
        <img
          src={imageUrl}
          alt={`${name} (${sku})`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${containerSizes} bg-gradient-to-br from-slate-100 to-slate-200/70 border border-slate-200/80 flex flex-col items-center justify-center text-slate-500 shrink-0 select-none px-2 text-center`}
      aria-label={`${name} visual placeholder`}
    >
      <CategoryGlyph
        category={category}
        className={size === 'sm' ? 'w-4 h-4 text-slate-500' : 'w-8 h-8 text-slate-400 mb-2'}
      />
      {size !== 'sm' && (
        <span className="font-mono text-xs font-medium text-slate-600 truncate max-w-full">
          {sku}
        </span>
      )}
    </div>
  );
}
