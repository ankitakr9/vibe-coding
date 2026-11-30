import React, { useState } from 'react';
import { X } from 'lucide-react';
import { createBankAccount } from '../lib/atmService';
import { BLUEPRINT_LIMITS, type AccountType } from '../types/atm';

interface OpenAccountModalProps {
  defaultOwnerUid: string;
  defaultHolderName: string;
  defaultHolderEmail: string;
  isAdminMode?: boolean;
  onCreated: (accountId: string) => void;
  onClose: () => void;
}

export function OpenAccountModal({
  defaultOwnerUid,
  defaultHolderName,
  defaultHolderEmail,
  isAdminMode = false,
  onCreated,
  onClose,
}: OpenAccountModalProps) {
  const [holderName, setHolderName] = useState(defaultHolderName);
  const [holderEmail, setHolderEmail] = useState(defaultHolderEmail);
  const [accountType, setAccountType] = useState<AccountType>('CHECKING');
  const [initialDollars, setInitialDollars] = useState('2500');
  const [dailyLimitDollars, setDailyLimitDollars] = useState('2000');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxInitialDollars = isAdminMode ? 100000 : 50000;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedBalance = Number(initialDollars);
    const parsedLimit = Number(dailyLimitDollars);

    if (holderName.trim().length < BLUEPRINT_LIMITS.HOLDER_NAME_MIN) {
      setError('Holder name must be at least 2 characters.');
      return;
    }
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0 || parsedBalance > maxInitialDollars) {
      setError(`Opening balance must be between $0 and $${maxInitialDollars.toLocaleString()}.`);
      return;
    }
    if (!Number.isFinite(parsedLimit) || parsedLimit < 100 || parsedLimit > 50000) {
      setError('Daily withdrawal limit must be between $100 and $50,000.');
      return;
    }
    if (!BLUEPRINT_LIMITS.PIN_PATTERN.test(pin)) {
      setError('PIN must be exactly 4 numeric digits (0-9).');
      return;
    }
    if (pin !== confirmPin) {
      setError('PIN confirmation does not match.');
      return;
    }

    setSubmitting(true);
    try {
      const accountId = await createBankAccount({
        ownerUid: defaultOwnerUid,
        holderName: holderName.trim(),
        holderEmail: holderEmail.trim(),
        accountType,
        initialBalanceCents: Math.round(parsedBalance * 100),
        dailyLimitCents: Math.round(parsedLimit * 100),
        pin,
      });
      onCreated(accountId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="open-account-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="open-account-title" className="text-base font-semibold text-slate-900">
              {isAdminMode ? 'Provision Customer ATM Account' : 'Open New ATM Account'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Issues a 12-digit Meridian card number and stores a salted SHA-256 PIN hash.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="acc-holder-name"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Account Holder Name
              </label>
              <input
                id="acc-holder-name"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.HOLDER_NAME_MAX}
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-teal-700"
              />
            </div>

            <div>
              <label
                htmlFor="acc-holder-email"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Holder Email
              </label>
              <input
                id="acc-holder-email"
                type="email"
                required
                maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
                value={holderEmail}
                onChange={(e) => setHolderEmail(e.target.value)}
                disabled={!isAdminMode}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">Account Type</span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
              {(['CHECKING', 'SAVINGS'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setAccountType(type)}
                  className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    accountType === type
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type === 'CHECKING' ? 'Checking Account' : 'Savings Account'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="acc-initial-balance"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Opening Deposit (USD)
              </label>
              <input
                id="acc-initial-balance"
                type="number"
                min={0}
                max={maxInitialDollars}
                step="0.01"
                required
                value={initialDollars}
                onChange={(e) => setInitialDollars(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-teal-700"
              />
            </div>

            <div>
              <label
                htmlFor="acc-daily-limit"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Daily ATM Limit (USD)
              </label>
              <input
                id="acc-daily-limit"
                type="number"
                min={100}
                max={50000}
                step="50"
                required
                value={dailyLimitDollars}
                onChange={(e) => setDailyLimitDollars(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label
                htmlFor="acc-pin"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                4-Digit ATM PIN
              </label>
              <input
                id="acc-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                placeholder="••••"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full px-3.5 py-2 text-sm font-mono tracking-[0.3em] border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-teal-700"
              />
            </div>

            <div>
              <label
                htmlFor="acc-pin-confirm"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Confirm 4-Digit PIN
              </label>
              <input
                id="acc-pin-confirm"
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                placeholder="••••"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full px-3.5 py-2 text-sm font-mono tracking-[0.3em] border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Issuing Card...' : 'Issue ATM Card'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
