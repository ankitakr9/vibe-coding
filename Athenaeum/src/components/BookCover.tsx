import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Book, COVER_IMAGES } from '../types/library';

interface BookCoverProps {
  book: Pick<Book, 'title' | 'author' | 'coverKey' | 'category' | 'shelfLocation'>;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-11 h-14 rounded',
  md: 'w-20 h-28 rounded-md',
  lg: 'w-28 h-40 rounded-lg',
};

const CATEGORY_PALETTES: Record<string, string> = {
  'Computer Science': 'from-[#1E3A8A] to-[#172554]',
  'Software Engineering': 'from-[#0F172A] to-[#1E293B]',
  'Architecture & Design': 'from-[#334155] to-[#0F172A]',
  'Literature & History': 'from-[#14532D] to-[#052E16]',
  'Natural Sciences': 'from-[#1E3A5F] to-[#0F172A]',
  Mathematics: 'from-[#312E81] to-[#1E1B4B]',
  Philosophy: 'from-[#3F3F46] to-[#18181B]',
  Economics: 'from-[#1E293B] to-[#090D16]',
};

export function BookCover({ book, size = 'md' }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const imageSrc =
    book.coverKey !== 'typographic' ? COVER_IMAGES[book.coverKey] : null;
  const gradient =
    CATEGORY_PALETTES[book.category] || 'from-slate-800 to-slate-950';

  if (imageSrc && !imgFailed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} relative overflow-hidden border border-slate-200 bg-slate-100 shrink-0`}
      >
        <img
          src={imageSrc}
          alt={`Hardcover edition of ${book.title} by ${book.author}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} relative overflow-hidden bg-gradient-to-br ${gradient} text-white shrink-0 flex flex-col justify-between p-2 border border-slate-800/30`}
      aria-label={`Typographic cover for ${book.title}`}
    >
      <div className="flex items-center justify-between opacity-75">
        <BookOpen className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        {size !== 'sm' && (
          <span className="font-mono text-[9px] tracking-tight truncate max-w-[60px]">
            {book.shelfLocation}
          </span>
        )}
      </div>
      {size !== 'sm' && (
        <div className="space-y-0.5">
          <p className="text-[10px] font-semibold leading-tight line-clamp-3 text-white/95">
            {book.title}
          </p>
          <p className="text-[8px] text-slate-300 truncate">{book.author}</p>
        </div>
      )}
    </div>
  );
}
