import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Plus, ShieldCheck } from 'lucide-react';
import { changeAccountPin, getEffectiveDailyWithdrawn } from '../lib/atmService';
import { formatAccountNumber, formatCurrency, verifyPin } from '../lib/crypto';
import { BLUEPRINT_LIMITS, type BankAccount } from '../types/atm';
import { EmvCard, StatusLabel } from './EmvCard';

interface SecurityPinPanelProps {
  accounts: BankAccount[];
  onOpenNewAccount: () => void;
}

export function SecurityPinPanel({ accounts, onOpenNewAccount }: SecurityPinPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(accounts[0]?.id ?? '');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedAccount = accounts.find((a) => a.id === selectedId) ?? accounts[0] ?? null;

  const handlePinUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    setError(null);
    setSuccess(null);

    if (selectedAccount.status !== 'ACTIVE') {
      setError(`Cannot change PIN while account is ${selectedAccount.status}.`);
      return;
    }
    if (!BLUEPRINT_LIMITS.PIN_PATTERN.test(currentPin)) {
      setError('Enter your current 4-digit PIN.');
      return;
    }
    if (!BLUEPRINT_LIMITS.PIN_PATTERN.test(newPin)) {
      setError('New PIN must be exactly 4 numeric digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('New PIN confirmation does not match.');
      return;
    }
    if (currentPin === newPin) {
      setError('Choose a new PIN that differs from your current PIN.');
      return;
    }

    setSubmitting(true);
    try {
      const valid = await verifyPin(currentPin, selectedAccount.pinSalt, selectedAccount.pinHash);
      if (!valid) {
        setError('Current PIN is incorrect.');
        return;
      }
      await changeAccountPin(selectedAccount.id, newPin);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setSuccess(
        `PIN updated for account ${formatAccountNumber(selectedAccount.accountNumber, true)}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update PIN.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Card Management · Cryptographic PIN Controls
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Cards &amp; PIN Security
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenNewAccount}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Open Additional Account
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Registered Accounts & Limits */}
        <div className="lg:col-span-7 space-y-4">
          {accounts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">No bank accounts yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Issue a Checking or Savings debit card to configure PIN settings and view limits.
              </p>
              <button
                type="button"
                onClick={onOpenNewAccount}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
              >
                Open Account
              </button>
            </div>
          ) : (
            accounts.map((acc) => {
              const used = getEffectiveDailyWithdrawn(acc);
              const pct = Math.min(100, Math.round((used / acc.dailyLimitCents) * 100));
              const isSelected = selectedAccount?.id === acc.id;

              return (
                <div
                  key={acc.id}
                  className={`bg-white border rounded-xl p-6 transition-colors ${
                    isSelected ? 'border-teal-600' : 'border-slate-200'
                  }`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                    <div className="sm:col-span-6">
                      <EmvCard
                        account={acc}
                        selected={isSelected}
                        showBalance
                        onSelect={() => setSelectedId(acc.id)}
                      />
                    </div>
                    <div className="sm:col-span-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">Account Status</span>
                        <StatusLabel status={acc.status} />
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Account Number</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {formatAccountNumber(acc.accountNumber, false)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Failed PIN Counter</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {acc.failedPinAttempts} / {BLUEPRINT_LIMITS.MAX_PIN_ATTEMPTS}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-slate-100">
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-slate-500">Daily ATM Usage</span>
                          <span className="font-mono tabular-nums text-slate-800">
                            {formatCurrency(used)} / {formatCurrency(acc.dailyLimitCents)}
                          </span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-teal-600 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Update PIN Form & Security Overview */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2.5 mb-1">
              <KeyRound className="w-4 h-4 text-teal-700" />
              <h2 className="text-base font-semibold text-slate-900">Change 4-Digit ATM PIN</h2>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              PINs are never stored in plain text. Every update generates a fresh 128-bit salt and
              SHA-256 digest.
            </p>

            {selectedAccount ? (
              <form onSubmit={handlePinUpdate} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800"
                  >
                    {error}
                  </div>
                )}
                {success && (
                  <div
                    role="status"
                    className="p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-xs text-emerald-800 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{success}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="pin-select-account"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Target Account
                  </label>
                  <select
                    id="pin-select-account"
                    value={selectedAccount.id}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-teal-700"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.accountType} · {formatAccountNumber(acc.accountNumber, true)} (
                        {acc.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sec-current-pin"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Current 4-Digit PIN
                  </label>
                  <input
                    id="sec-current-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    placeholder="••••"
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-full px-3.5 py-2 text-sm font-mono tracking-[0.3em] border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-teal-700"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="sec-new-pin"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      New PIN
                    </label>
                    <input
                      id="sec-new-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      placeholder="••••"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      className="w-full px-3.5 py-2 text-sm font-mono tracking-[0.3em] border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sec-confirm-pin"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Confirm New PIN
                    </label>
                    <input
                      id="sec-confirm-pin"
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

                <button
                  type="submit"
                  disabled={submitting || selectedAccount.status !== 'ACTIVE'}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Updating PIN...' : 'Update PIN'}
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500">
                Open an account first to configure PIN controls.
              </p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-slate-900">
              <ShieldCheck className="w-4 h-4 text-teal-700" />
              <h3 className="text-sm font-semibold">Active Account Protections</h3>
            </div>
            <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
              <li>
                3 consecutive wrong PIN entries automatically lock the card until cleared by an
                administrator.
              </li>
              <li>
                Every deposit and withdrawal commits both the updated balance and the immutable
                ledger entry atomically.
              </li>
              <li>
                Daily ATM withdrawal caps reset automatically at midnight local calendar date.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
