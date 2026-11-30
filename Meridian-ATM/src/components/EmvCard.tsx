import { useState } from 'react';
import { CheckCircle2, Lock, Snowflake, Ban } from 'lucide-react';
import { formatAccountNumber, formatCurrency } from '../lib/crypto';
import type { BankAccount } from '../types/atm';

interface EmvCardProps {
  account: BankAccount;
  selected?: boolean;
  showBalance?: boolean;
  onSelect?: () => void;
}

const CARD_TEXTURE_URL = '/src/assets/images/bank_card_surface_1796060945801.jpg';

export function StatusLabel({ status }: { status: BankAccount['status'] }) {
  if (status === 'ACTIVE') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Active
      </span>
    );
  }
  if (status === 'FROZEN') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <Snowflake className="w-3.5 h-3.5 shrink-0" />
        Frozen
      </span>
    );
  }
  if (status === 'LOCKED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        PIN Locked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
      <Ban className="w-3.5 h-3.5 shrink-0" />
      Closed
    </span>
  );
}

export function EmvCard({
  account,
  selected = false,
  showBalance = false,
  onSelect,
}: EmvCardProps) {
  const [imgError, setImgError] = useState(false);

  const statusText =
    account.status === 'ACTIVE'
      ? 'Active'
      : account.status === 'FROZEN'
        ? 'Frozen'
        : account.status === 'LOCKED'
          ? 'Locked'
          : 'Closed';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative w-full text-left rounded-xl overflow-hidden aspect-[1.68/1] transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 cursor-pointer ${
        selected
          ? 'ring-2 ring-teal-600 ring-offset-2 ring-offset-[#F6F7F9]'
          : 'border border-slate-300 hover:-translate-y-0.5'
      }`}
    >
      {/* Brushed Titanium Card Surface */}
      {!imgError ? (
        <img
          src={CARD_TEXTURE_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950" />
      )}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/70 via-slate-900/45 to-teal-950/75" />

      <div className="relative h-full p-5 flex flex-col justify-between text-white">
        {/* Top Row: Bank mark & account type */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">Meridian Bank</div>
            <div className="text-xs text-slate-300 mt-0.5">
              {account.accountType === 'CHECKING' ? 'Checking Debit' : 'Savings Reserve'} ·{' '}
              {statusText}
            </div>
          </div>

          {/* EMV Gold/Silver Contact Chip SVG */}
          <svg
            width="38"
            height="28"
            viewBox="0 0 38 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0 opacity-90"
          >
            <rect
              x="0.75"
              y="0.75"
              width="36.5"
              height="26.5"
              rx="4.5"
              fill="#D4C5A1"
              fillOpacity="0.22"
              stroke="#E2D5B5"
              strokeWidth="1.2"
            />
            <line x1="13" y1="1" x2="13" y2="27" stroke="#E2D5B5" strokeWidth="1" strokeOpacity="0.7" />
            <line x1="25" y1="1" x2="25" y2="27" stroke="#E2D5B5" strokeWidth="1" strokeOpacity="0.7" />
            <line x1="1" y1="10" x2="13" y2="10" stroke="#E2D5B5" strokeWidth="1" strokeOpacity="0.7" />
            <line x1="1" y1="18" x2="13" y2="18" stroke="#E2D5B5" strokeWidth="1" strokeOpacity="0.7" />
            <line x1="25" y1="10" x2="37" y2="10" stroke="#E2D5B5" strokeWidth="1" strokeOpacity="0.7" />
            <line x1="25" y1="18" x2="37" y2="18" stroke="#E2D5B5" strokeWidth="1" strokeOpacity="0.7" />
          </svg>
        </div>

        {/* Middle Row: Account Number */}
        <div className="font-mono tabular-nums text-lg sm:text-xl tracking-[0.14em] text-white/95">
          {formatAccountNumber(account.accountNumber, !selected)}
        </div>

        {/* Bottom Row: Cardholder & Optional Balance */}
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] text-slate-300">Cardholder</div>
            <div className="text-sm font-medium text-white truncate">{account.holderName}</div>
          </div>

          {showBalance ? (
            <div className="text-right shrink-0">
              <div className="text-[11px] text-slate-300">Available</div>
              <div className="font-mono tabular-nums text-base font-semibold text-teal-200">
                {formatCurrency(account.balanceCents)}
              </div>
            </div>
          ) : (
            <div className="text-right shrink-0">
              <div className="text-[11px] text-slate-300">Card Ending</div>
              <div className="font-mono tabular-nums text-sm font-medium text-white">
                •••• {account.cardLast4}
              </div>
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
