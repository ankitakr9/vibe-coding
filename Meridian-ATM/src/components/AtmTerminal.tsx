import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Delete,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Printer,
  ReceiptText,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import {
  changeAccountPin,
  getEffectiveDailyWithdrawn,
  logBalanceInquiry,
  performDeposit,
  performWithdrawal,
  recordPinAttempt,
} from '../lib/atmService';
import {
  computeDenominations,
  formatAccountNumber,
  formatCurrency,
  verifyPin,
} from '../lib/crypto';
import { BLUEPRINT_LIMITS, type AtmTransaction, type BankAccount } from '../types/atm';
import { EmvCard, StatusLabel } from './EmvCard';
import { downloadReceiptText, ReceiptModal } from './ReceiptModal';

interface AtmTerminalProps {
  userUid: string;
  accounts: BankAccount[];
  loading: boolean;
  onOpenNewAccount: () => void;
  onNavigateToTransactions: () => void;
}

type TerminalStep =
  | 'CARD_SELECT'
  | 'PIN_ENTRY'
  | 'MENU'
  | 'WITHDRAW'
  | 'DEPOSIT'
  | 'BALANCE'
  | 'CHANGE_PIN'
  | 'RECEIPT';

const FAST_CASH_PRESETS = [20, 40, 60, 100, 200, 500];
const DEPOSIT_PRESETS = [50, 100, 250, 500, 1000, 2500];

export function AtmTerminal({
  userUid,
  accounts,
  loading,
  onOpenNewAccount,
  onNavigateToTransactions,
}: AtmTerminalProps) {
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [step, setStep] = useState<TerminalStep>('CARD_SELECT');
  const [pinInput, setPinInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [depositSource, setDepositSource] = useState<'Cash Deposit' | 'Check Deposit'>(
    'Cash Deposit'
  );
  const [depositMemo, setDepositMemo] = useState('');

  // PIN change flow inside terminal
  const [pinChangeStage, setPinChangeStage] = useState<'CURRENT' | 'NEW' | 'CONFIRM'>('CURRENT');
  const [pendingNewPin, setPendingNewPin] = useState('');

  const [busy, setBusy] = useState(false);
  const [screenError, setScreenError] = useState<string | null>(null);
  const [screenNotice, setScreenNotice] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<AtmTransaction | null>(null);
  const [dispensedBills, setDispensedBills] = useState<{ bill: number; count: number }[]>([]);
  const [receiptModalTx, setReceiptModalTx] = useState<AtmTransaction | null>(null);

  const activeAccount = accounts.find((a) => a.id === selectedAccountId) ?? null;

  // Keep selected account valid if accounts list changes
  useEffect(() => {
    if (selectedAccountId && !accounts.some((a) => a.id === selectedAccountId)) {
      setSelectedAccountId(null);
      setStep('CARD_SELECT');
      setPinInput('');
    }
  }, [accounts, selectedAccountId]);

  const handleInsertCard = (account: BankAccount) => {
    setSelectedAccountId(account.id);
    setPinInput('');
    setAmountInput('');
    setScreenError(null);
    setScreenNotice(null);
    setDispensedBills([]);
    setStep('PIN_ENTRY');
  };

  const handleEjectCard = useCallback(() => {
    setSelectedAccountId(null);
    setStep('CARD_SELECT');
    setPinInput('');
    setAmountInput('');
    setScreenError(null);
    setScreenNotice(null);
    setDispensedBills([]);
    setPinChangeStage('CURRENT');
    setPendingNewPin('');
  }, []);

  const handleVerifyPin = useCallback(async () => {
    if (!activeAccount) return;
    if (activeAccount.status !== 'ACTIVE') {
      setScreenError(
        activeAccount.status === 'LOCKED'
          ? 'Card is locked after 3 failed PIN attempts. An administrator must unlock this account.'
          : activeAccount.status === 'FROZEN'
            ? 'This account is frozen. Contact an administrator to restore access.'
            : 'This account is closed and cannot be accessed at an ATM.'
      );
      return;
    }
    if (pinInput.length !== 4) {
      setScreenError('Enter all 4 digits of your PIN.');
      return;
    }

    setBusy(true);
    setScreenError(null);
    try {
      const ok = await verifyPin(pinInput, activeAccount.pinSalt, activeAccount.pinHash);
      if (ok) {
        await recordPinAttempt(activeAccount, true);
        setPinInput('');
        setStep('MENU');
      } else {
        const result = await recordPinAttempt(activeAccount, false);
        setPinInput('');
        if (result.locked) {
          setScreenError(
            'Incorrect PIN. Card locked after 3 failed attempts for your protection.'
          );
        } else {
          const remaining = BLUEPRINT_LIMITS.MAX_PIN_ATTEMPTS - result.attempts;
          setScreenError(
            `Incorrect PIN. ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} remaining.`
          );
        }
      }
    } catch (err) {
      setScreenError(err instanceof Error ? err.message : 'Unable to verify PIN.');
    } finally {
      setBusy(false);
    }
  }, [activeAccount, pinInput]);

  const handleWithdrawExecute = useCallback(
    async (dollarsOverride?: number) => {
      if (!activeAccount) return;
      const dollars = dollarsOverride ?? Number(amountInput);
      if (!Number.isFinite(dollars) || dollars <= 0) {
        setScreenError('Enter a valid withdrawal amount.');
        return;
      }
      if (dollars % 10 !== 0) {
        setScreenError('Cash dispenser only issues multiples of $10.');
        return;
      }

      const amountCents = Math.round(dollars * 100);
      setBusy(true);
      setScreenError(null);
      try {
        const tx = await performWithdrawal(activeAccount, userUid, amountCents);
        setLastReceipt(tx);
        setDispensedBills(computeDenominations(amountCents));
        setAmountInput('');
        setStep('RECEIPT');
      } catch (err) {
        setScreenError(err instanceof Error ? err.message : 'Withdrawal declined.');
      } finally {
        setBusy(false);
      }
    },
    [activeAccount, amountInput, userUid]
  );

  const handleDepositExecute = useCallback(
    async (dollarsOverride?: number) => {
      if (!activeAccount) return;
      const dollars = dollarsOverride ?? Number(amountInput);
      if (!Number.isFinite(dollars) || dollars <= 0) {
        setScreenError('Enter a valid deposit amount.');
        return;
      }
      const amountCents = Math.round(dollars * 100);
      const label = depositMemo.trim()
        ? `${depositSource}: ${depositMemo.trim()}`
        : `ATM ${depositSource}`;

      setBusy(true);
      setScreenError(null);
      try {
        const tx = await performDeposit(activeAccount, userUid, amountCents, label);
        setLastReceipt(tx);
        setDispensedBills([]);
        setAmountInput('');
        setDepositMemo('');
        setStep('RECEIPT');
      } catch (err) {
        setScreenError(err instanceof Error ? err.message : 'Deposit failed.');
      } finally {
        setBusy(false);
      }
    },
    [activeAccount, amountInput, depositMemo, depositSource, userUid]
  );

  const handleBalanceReceipt = async () => {
    if (!activeAccount) return;
    setBusy(true);
    setScreenError(null);
    try {
      const tx = await logBalanceInquiry(activeAccount, userUid);
      setLastReceipt(tx);
      setDispensedBills([]);
      setStep('RECEIPT');
    } catch (err) {
      setScreenError(err instanceof Error ? err.message : 'Unable to record inquiry.');
    } finally {
      setBusy(false);
    }
  };

  const handlePinChangeSubmit = useCallback(async () => {
    if (!activeAccount) return;
    if (pinInput.length !== 4) {
      setScreenError('Enter a 4-digit PIN.');
      return;
    }

    setScreenError(null);
    if (pinChangeStage === 'CURRENT') {
      setBusy(true);
      try {
        const valid = await verifyPin(pinInput, activeAccount.pinSalt, activeAccount.pinHash);
        if (!valid) {
          setScreenError('Current PIN does not match.');
          setPinInput('');
          return;
        }
        setPinInput('');
        setPinChangeStage('NEW');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (pinChangeStage === 'NEW') {
      setPendingNewPin(pinInput);
      setPinInput('');
      setPinChangeStage('CONFIRM');
      return;
    }

    if (pinInput !== pendingNewPin) {
      setScreenError('New PIN confirmation does not match. Start again.');
      setPinInput('');
      setPendingNewPin('');
      setPinChangeStage('NEW');
      return;
    }

    setBusy(true);
    try {
      await changeAccountPin(activeAccount.id, pinInput);
      setPinInput('');
      setPendingNewPin('');
      setPinChangeStage('CURRENT');
      setScreenNotice('PIN updated successfully. Your new salted hash is active immediately.');
      setStep('MENU');
    } catch (err) {
      setScreenError(err instanceof Error ? err.message : 'Unable to update PIN.');
    } finally {
      setBusy(false);
    }
  }, [activeAccount, pendingNewPin, pinChangeStage, pinInput]);

  // Tactile Keypad Handlers
  const handleKeypadDigit = useCallback(
    (digit: string) => {
      if (busy) return;
      setScreenError(null);
      if (step === 'PIN_ENTRY' || step === 'CHANGE_PIN') {
        setPinInput((prev) => (prev.length < 4 ? prev + digit : prev));
      } else if (step === 'WITHDRAW' || step === 'DEPOSIT') {
        setAmountInput((prev) => {
          const next = (prev + digit).replace(/^0+(?=\d)/, '');
          return next.length <= 6 ? next : prev;
        });
      }
    },
    [busy, step]
  );

  const handleKeypadClear = useCallback(() => {
    if (busy) return;
    setScreenError(null);
    if (step === 'PIN_ENTRY' || step === 'CHANGE_PIN') {
      setPinInput((prev) => prev.slice(0, -1));
    } else if (step === 'WITHDRAW' || step === 'DEPOSIT') {
      setAmountInput((prev) => prev.slice(0, -1));
    }
  }, [busy, step]);

  const handleKeypadCancel = useCallback(() => {
    if (busy) return;
    setScreenError(null);
    setScreenNotice(null);
    if (step === 'PIN_ENTRY') {
      handleEjectCard();
    } else if (step === 'MENU') {
      handleEjectCard();
    } else if (step !== 'CARD_SELECT') {
      setPinInput('');
      setAmountInput('');
      setPinChangeStage('CURRENT');
      setPendingNewPin('');
      setStep('MENU');
    }
  }, [busy, handleEjectCard, step]);

  const handleKeypadEnter = useCallback(() => {
    if (busy) return;
    if (step === 'PIN_ENTRY') {
      void handleVerifyPin();
    } else if (step === 'WITHDRAW') {
      void handleWithdrawExecute();
    } else if (step === 'DEPOSIT') {
      void handleDepositExecute();
    } else if (step === 'CHANGE_PIN') {
      void handlePinChangeSubmit();
    }
  }, [
    busy,
    handleDepositExecute,
    handlePinChangeSubmit,
    handleVerifyPin,
    handleWithdrawExecute,
    step,
  ]);

  // Physical keyboard support for keypad states
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (step !== 'PIN_ENTRY' && step !== 'WITHDRAW' && step !== 'DEPOSIT' && step !== 'CHANGE_PIN') {
        return;
      }
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleKeypadDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeypadClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleKeypadEnter();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleKeypadCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeypadCancel, handleKeypadClear, handleKeypadDigit, handleKeypadEnter, step]);

  const usedTodayCents = activeAccount ? getEffectiveDailyWithdrawn(activeAccount) : 0;
  const remainingDailyCents = activeAccount
    ? Math.max(0, activeAccount.dailyLimitCents - usedTodayCents)
    : 0;
  const previewWithdrawCents = Number(amountInput) > 0 ? Math.round(Number(amountInput) * 100) : 0;
  const previewBills =
    step === 'WITHDRAW' && previewWithdrawCents > 0 && previewWithdrawCents % 1000 === 0
      ? computeDenominations(previewWithdrawCents)
      : [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Terminal {BLUEPRINT_LIMITS.TERMINAL_ID} · Self-Service Kiosk
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            ATM Banking Terminal
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNavigateToTransactions}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ReceiptText className="w-4 h-4" />
            View Statement
          </button>
          <button
            type="button"
            onClick={onOpenNewAccount}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Open New Account
          </button>
        </div>
      </div>

      {/* Main 12-Column Terminal Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left 7 Columns: Matte Anodized ATM Hardware Terminal */}
        <div className="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between text-slate-100">
          {/* Terminal Top Hardware Strip */}
          <div>
            <div className="flex items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold tracking-tight text-white">
                  Meridian ATM
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {BLUEPRINT_LIMITS.TERMINAL_ID}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <span>
                  {activeAccount
                    ? `Card Inserted · •••• ${activeAccount.cardLast4}`
                    : 'Card Reader Ready'}
                </span>
                {activeAccount && (
                  <button
                    type="button"
                    onClick={handleEjectCard}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Eject Card
                  </button>
                )}
              </div>
            </div>

            {/* Interactive ATM Display Screen */}
            <div className="bg-[#0B1220] border border-slate-700/80 rounded-xl p-6 min-h-[340px] flex flex-col justify-between">
              {screenError && (
                <div
                  role="alert"
                  className="mb-4 p-3.5 rounded-lg border border-red-500/40 bg-red-950/60 text-sm text-red-200 flex items-start gap-2.5"
                >
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{screenError}</span>
                </div>
              )}

              {screenNotice && (
                <div
                  role="status"
                  className="mb-4 p-3.5 rounded-lg border border-emerald-500/40 bg-emerald-950/60 text-sm text-emerald-200 flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{screenNotice}</span>
                </div>
              )}

              {/* STEP 1: CARD INSERTION */}
              {step === 'CARD_SELECT' && (
                <div className="flex-1 flex flex-col justify-center">
                  {loading ? (
                    <div className="space-y-3 py-6">
                      <div className="h-5 w-48 bg-slate-800 rounded animate-pulse" />
                      <div className="h-14 w-full bg-slate-800/70 rounded-lg animate-pulse" />
                      <div className="h-14 w-full bg-slate-800/70 rounded-lg animate-pulse" />
                    </div>
                  ) : accounts.length === 0 ? (
                    <div className="text-center py-6">
                      <CreditCard className="w-10 h-10 text-teal-400 mx-auto mb-3" />
                      <h2 className="text-lg font-semibold text-white">
                        No ATM Card Found on Your Profile
                      </h2>
                      <p className="text-sm text-slate-400 mt-1.5 max-w-md mx-auto">
                        Issue your first Meridian Checking or Savings debit card with a custom
                        4-digit PIN and opening balance to begin transactions.
                      </p>
                      <button
                        type="button"
                        onClick={onOpenNewAccount}
                        className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-500 rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Issue Your First ATM Card
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-mono text-teal-400 tracking-wide mb-1">
                        STEP 1 OF 2 · CARD READER
                      </p>
                      <h2 className="text-xl font-semibold text-white mb-2">
                        Insert an ATM card to begin
                      </h2>
                      <p className="text-sm text-slate-400 mb-5">
                        Select one of your registered accounts below or click a card on the right
                        panel.
                      </p>
                      <div className="space-y-2.5">
                        {accounts.map((acc) => (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => handleInsertCard(acc)}
                            className="w-full px-4 py-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-teal-500/60 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
                          >
                            <div>
                              <div className="text-sm font-semibold text-white">
                                {acc.accountType === 'CHECKING' ? 'Checking' : 'Savings'} ·{' '}
                                <span className="font-mono tabular-nums">
                                  {formatAccountNumber(acc.accountNumber, true)}
                                </span>
                              </div>
                              <div className="text-xs text-slate-400 mt-0.5">
                                {acc.holderName} · Status: {acc.status}
                              </div>
                            </div>
                            <span className="text-xs font-medium text-teal-300 whitespace-nowrap shrink-0">
                              Insert Card →
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: PIN AUTHENTICATION */}
              {step === 'PIN_ENTRY' && activeAccount && (
                <div className="flex-1 flex flex-col justify-center">
                  <p className="text-xs font-mono text-teal-400 tracking-wide mb-1">
                    STEP 2 OF 2 · PIN VERIFICATION
                  </p>
                  <h2 className="text-xl font-semibold text-white">
                    Enter your 4-digit PIN
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Card {formatAccountNumber(activeAccount.accountNumber, true)} ·{' '}
                    {activeAccount.holderName}
                  </p>

                  {activeAccount.status !== 'ACTIVE' ? (
                    <div className="mt-6 p-4 rounded-lg bg-amber-950/50 border border-amber-500/40 text-sm text-amber-200 flex items-start gap-3">
                      <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-amber-100">
                          Account {activeAccount.status}
                        </div>
                        <p className="mt-1 text-amber-200/90">
                          {activeAccount.status === 'LOCKED'
                            ? 'This card is locked after 3 incorrect PIN attempts. Ask an administrator to unlock or reset your PIN in the Admin Console.'
                            : activeAccount.status === 'FROZEN'
                              ? 'This account is currently frozen by an administrator.'
                              : 'This account has been closed.'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="mt-6 flex items-center gap-3">
                        {[0, 1, 2, 3].map((idx) => {
                          const filled = idx < pinInput.length;
                          return (
                            <div
                              key={idx}
                              className={`w-14 h-16 rounded-lg border flex items-center justify-center font-mono text-2xl transition-colors ${
                                filled
                                  ? 'border-teal-400 bg-teal-950/50 text-white'
                                  : 'border-slate-700 bg-slate-900/90 text-slate-600'
                              }`}
                            >
                              {filled ? '•' : '—'}
                            </div>
                          );
                        })}
                      </div>

                      <p className="text-xs text-slate-400 mt-4">
                        Use the keypad below or type digits on your keyboard. Press Enter to verify.
                        Failed attempts: {activeAccount.failedPinAttempts} /{' '}
                        {BLUEPRINT_LIMITS.MAX_PIN_ATTEMPTS}
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* STEP 3: AUTHENTICATED ATM MAIN MENU */}
              {step === 'MENU' && activeAccount && (
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-800">
                    <div>
                      <p className="text-xs text-slate-400">
                        {activeAccount.accountType === 'CHECKING' ? 'Checking' : 'Savings'} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatAccountNumber(activeAccount.accountNumber, true)}
                        </span>
                      </p>
                      <div className="font-mono tabular-nums text-3xl font-bold text-white mt-1">
                        {formatCurrency(activeAccount.balanceCents)}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Daily ATM Allowance Left</p>
                      <div className="font-mono tabular-nums text-sm font-semibold text-teal-300 mt-1">
                        {formatCurrency(remainingDailyCents)} /{' '}
                        {formatCurrency(activeAccount.dailyLimitCents)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
                    <button
                      type="button"
                      onClick={() => {
                        setScreenError(null);
                        setScreenNotice(null);
                        setAmountInput('');
                        setStep('WITHDRAW');
                      }}
                      className="p-4 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/90 hover:border-teal-500/70 text-left transition-colors cursor-pointer"
                    >
                      <ArrowUpRight className="w-5 h-5 text-teal-400 mb-2" />
                      <div className="text-sm font-semibold text-white">Withdraw Cash</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Fast cash or custom $10 multiples
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setScreenError(null);
                        setScreenNotice(null);
                        setAmountInput('');
                        setStep('DEPOSIT');
                      }}
                      className="p-4 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/90 hover:border-teal-500/70 text-left transition-colors cursor-pointer"
                    >
                      <ArrowDownLeft className="w-5 h-5 text-emerald-400 mb-2" />
                      <div className="text-sm font-semibold text-white">Deposit Funds</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Cash or check deposit with instant credit
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setScreenError(null);
                        setScreenNotice(null);
                        setStep('BALANCE');
                      }}
                      className="p-4 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/90 hover:border-teal-500/70 text-left transition-colors cursor-pointer"
                    >
                      <Eye className="w-5 h-5 text-sky-400 mb-2" />
                      <div className="text-sm font-semibold text-white">Balance Inquiry</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Account summary &amp; official receipt
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setScreenError(null);
                        setScreenNotice(null);
                        setPinInput('');
                        setPendingNewPin('');
                        setPinChangeStage('CURRENT');
                        setStep('CHANGE_PIN');
                      }}
                      className="p-4 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/90 hover:border-teal-500/70 text-left transition-colors cursor-pointer"
                    >
                      <KeyRound className="w-5 h-5 text-amber-400 mb-2" />
                      <div className="text-sm font-semibold text-white">Change PIN</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Update 4-digit security code
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4A: WITHDRAWAL */}
              {step === 'WITHDRAW' && activeAccount && (
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h2 className="text-lg font-semibold text-white">Cash Withdrawal</h2>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        Available: {formatCurrency(activeAccount.balanceCents)}
                      </span>
                    </div>

                    {/* Fast Cash Grid */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {FAST_CASH_PRESETS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={busy}
                          onClick={() => void handleWithdrawExecute(amt)}
                          className="py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-teal-900/60 border border-slate-700 hover:border-teal-500 font-mono tabular-nums text-sm font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          ${amt}
                        </button>
                      ))}
                    </div>

                    {/* Custom Keypad Entry */}
                    <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[11px] text-slate-400">
                          Custom Amount (multiples of $10)
                        </div>
                        <div className="font-mono tabular-nums text-2xl font-bold text-white mt-0.5">
                          ${amountInput ? Number(amountInput).toLocaleString() : '0'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy || !amountInput}
                        onClick={() => void handleWithdrawExecute()}
                        className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {busy ? 'Dispensing...' : 'Dispense Cash'}
                      </button>
                    </div>

                    {previewBills.length > 0 && (
                      <p className="text-xs font-mono text-teal-300 mt-2.5 tabular-nums">
                        Bill mix: {previewBills.map((b) => `$${b.bill} × ${b.count}`).join(' · ')}
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 mt-4">
                    Remaining daily limit: {formatCurrency(remainingDailyCents)} · Press Cancel to
                    return to menu
                  </p>
                </div>
              )}

              {/* STEP 4B: DEPOSIT */}
              {step === 'DEPOSIT' && activeAccount && (
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h2 className="text-lg font-semibold text-white">Deposit Funds</h2>
                      <div className="flex items-center gap-1 p-0.5 bg-slate-900 border border-slate-700 rounded-lg">
                        {(['Cash Deposit', 'Check Deposit'] as const).map((src) => (
                          <button
                            key={src}
                            type="button"
                            onClick={() => setDepositSource(src)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                              depositSource === src
                                ? 'bg-teal-700 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {src === 'Cash Deposit' ? 'Cash' : 'Check'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {DEPOSIT_PRESETS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={busy}
                          onClick={() => setAmountInput(String(amt))}
                          className="py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 font-mono tabular-nums text-sm font-medium text-slate-100 transition-colors cursor-pointer"
                        >
                          +${amt.toLocaleString()}
                        </button>
                      ))}
                    </div>

                    <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-700 space-y-3">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="text-[11px] text-slate-400">
                            Deposit Amount ({depositSource})
                          </div>
                          <div className="font-mono tabular-nums text-2xl font-bold text-emerald-300 mt-0.5">
                            +${amountInput ? Number(amountInput).toLocaleString() : '0'}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy || !amountInput}
                          onClick={() => void handleDepositExecute()}
                          className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {busy ? 'Crediting...' : 'Confirm Deposit'}
                        </button>
                      </div>

                      <input
                        type="text"
                        maxLength={120}
                        placeholder="Optional memo (e.g., Payroll check, Cash envelope)"
                        value={depositMemo}
                        onChange={(e) => setDepositMemo(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded-md text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 mt-4">
                    Single deposit limit: $50,000.00 · Funds credit immediately upon confirmation
                  </p>
                </div>
              )}

              {/* STEP 4C: BALANCE INQUIRY */}
              {step === 'BALANCE' && activeAccount && (
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-mono text-teal-400 mb-1">ACCOUNT BALANCE INQUIRY</p>
                    <h2 className="text-xl font-semibold text-white mb-5">
                      {activeAccount.holderName}
                    </h2>

                    <div className="divide-y divide-slate-800 border-t border-b border-slate-800 text-sm">
                      <div className="py-3 flex justify-between gap-4">
                        <span className="text-slate-400">Account Number</span>
                        <span className="font-mono tabular-nums text-white">
                          {formatAccountNumber(activeAccount.accountNumber, false)}
                        </span>
                      </div>
                      <div className="py-3 flex justify-between gap-4">
                        <span className="text-slate-400">Account Type</span>
                        <span className="text-white">{activeAccount.accountType}</span>
                      </div>
                      <div className="py-3 flex justify-between gap-4">
                        <span className="text-slate-400">Available Balance</span>
                        <span className="font-mono tabular-nums text-lg font-bold text-teal-300">
                          {formatCurrency(activeAccount.balanceCents)}
                        </span>
                      </div>
                      <div className="py-3 flex justify-between gap-4">
                        <span className="text-slate-400">Withdrawn Today</span>
                        <span className="font-mono tabular-nums text-slate-200">
                          {formatCurrency(usedTodayCents)} /{' '}
                          {formatCurrency(activeAccount.dailyLimitCents)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setStep('MENU')}
                      className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                    >
                      Back to Menu
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleBalanceReceipt()}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      {busy ? 'Recording Inquiry...' : 'Log Inquiry & Print Receipt'}
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4D: CHANGE PIN */}
              {step === 'CHANGE_PIN' && activeAccount && (
                <div className="flex-1 flex flex-col justify-center">
                  <p className="text-xs font-mono text-amber-400 mb-1">
                    SECURITY · UPDATE 4-DIGIT PIN
                  </p>
                  <h2 className="text-xl font-semibold text-white">
                    {pinChangeStage === 'CURRENT'
                      ? 'Enter your current 4-digit PIN'
                      : pinChangeStage === 'NEW'
                        ? 'Enter your new 4-digit PIN'
                        : 'Re-enter your new 4-digit PIN to confirm'}
                  </h2>

                  <div className="mt-6 flex items-center gap-3">
                    {[0, 1, 2, 3].map((idx) => {
                      const filled = idx < pinInput.length;
                      return (
                        <div
                          key={idx}
                          className={`w-14 h-16 rounded-lg border flex items-center justify-center font-mono text-2xl transition-colors ${
                            filled
                              ? 'border-amber-400 bg-amber-950/40 text-white'
                              : 'border-slate-700 bg-slate-900 text-slate-600'
                          }`}
                        >
                          {filled ? '•' : '—'}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-400 mt-4">
                    Press Enter on the keypad to proceed or Cancel to return to the menu.
                  </p>
                </div>
              )}

              {/* STEP 5: RECEIPT & DISPENSER CONFIRMATION */}
              {step === 'RECEIPT' && lastReceipt && (
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5 text-emerald-400 mb-2">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="text-sm font-semibold">Transaction Completed</span>
                    </div>
                    <h2 className="text-xl font-bold text-white font-mono tabular-nums">
                      {lastReceipt.type === 'BALANCE_INQUIRY'
                        ? `Balance: ${formatCurrency(lastReceipt.balanceAfterCents)}`
                        : `${lastReceipt.type === 'WITHDRAWAL' ? '-' : '+'}${formatCurrency(lastReceipt.amountCents)}`}
                    </h2>
                    <p className="text-xs font-mono text-slate-400 mt-1">
                      Ref {lastReceipt.referenceCode} · New Available Balance:{' '}
                      <span className="text-white font-semibold">
                        {formatCurrency(lastReceipt.balanceAfterCents)}
                      </span>
                    </p>

                    {dispensedBills.length > 0 && (
                      <div className="mt-4 p-3.5 rounded-lg bg-slate-900 border border-teal-500/40">
                        <div className="flex items-center gap-2 text-xs text-teal-300 font-medium mb-2">
                          <Banknote className="w-4 h-4" />
                          <span>Cash Dispenser Tray — Take Your Notes</span>
                        </div>
                        <div className="flex flex-wrap gap-2 animate-bill-dispense">
                          {dispensedBills.map((d) => (
                            <div
                              key={d.bill}
                              className="px-3 py-1.5 rounded bg-emerald-950/80 border border-emerald-500/40 font-mono text-xs text-emerald-200 tabular-nums"
                            >
                              ${d.bill} bill × {d.count}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReceiptModalTx(lastReceipt)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        View / Print Receipt
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadReceiptText(lastReceipt, activeAccount?.holderName)
                        }
                        className="px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 rounded-lg transition-colors cursor-pointer"
                      >
                        Save .txt
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDispensedBills([]);
                          setStep('MENU');
                        }}
                        className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 rounded-lg transition-colors cursor-pointer"
                      >
                        Another Transaction
                      </button>
                      <button
                        type="button"
                        onClick={handleEjectCard}
                        className="px-3.5 py-2 text-xs font-medium text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors cursor-pointer"
                      >
                        Eject Card
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Physical Tactile Numeric Keypad */}
          <div className="mt-6 pt-6 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-8 grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleKeypadDigit(digit)}
                  className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 active:translate-y-px border border-slate-700 font-mono text-base font-semibold text-white transition-all cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleKeypadClear}
                aria-label="Backspace"
                className="h-11 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 transition-colors cursor-pointer"
              >
                <Delete className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleKeypadDigit('0')}
                className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 active:translate-y-px border border-slate-700 font-mono text-base font-semibold text-white transition-all cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => handleKeypadDigit('00')}
                disabled={step === 'PIN_ENTRY' || step === 'CHANGE_PIN'}
                className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 border border-slate-700 font-mono text-sm font-semibold text-slate-200 transition-all cursor-pointer"
              >
                00
              </button>
            </div>

            <div className="sm:col-span-4 flex sm:flex-col gap-2.5">
              <button
                type="button"
                onClick={handleKeypadCancel}
                className="flex-1 h-11 px-4 rounded-lg bg-red-900/70 hover:bg-red-800/80 border border-red-700/60 text-xs font-semibold tracking-wide text-red-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setPinInput('');
                  setAmountInput('');
                  setScreenError(null);
                }}
                className="flex-1 h-11 px-4 rounded-lg bg-amber-900/60 hover:bg-amber-800/70 border border-amber-700/60 text-xs font-semibold tracking-wide text-amber-100 transition-colors cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleKeypadEnter}
                className="flex-1 h-11 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/60 text-xs font-semibold tracking-wide text-white transition-colors disabled:opacity-50 cursor-pointer"
              >
                Enter
              </button>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Wallet Cards & Session Receipt Drawer */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Card Wallet */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex-1">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Your ATM Cards</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any card to insert it into the terminal reader.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {accounts.length} {accounts.length === 1 ? 'card' : 'cards'}
              </span>
            </div>

            {loading ? (
              <div className="aspect-[1.68/1] w-full rounded-xl bg-slate-100 animate-pulse" />
            ) : accounts.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-xl p-8 text-center">
                <Wallet className="w-8 h-8 text-slate-400 mx-auto mb-2.5" />
                <p className="text-sm font-medium text-slate-800">No cards issued yet</p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Create a checking or savings account with a 4-digit PIN to activate the ATM.
                </p>
                <button
                  type="button"
                  onClick={onOpenNewAccount}
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
                >
                  Open Account
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {accounts.map((acc) => {
                  const isInserted = acc.id === selectedAccountId;
                  const unlocked = isInserted && step !== 'CARD_SELECT' && step !== 'PIN_ENTRY';
                  return (
                    <div key={acc.id} className="space-y-2">
                      <EmvCard
                        account={acc}
                        selected={isInserted}
                        showBalance={unlocked}
                        onSelect={() => handleInsertCard(acc)}
                      />
                      <div className="flex items-center justify-between px-1 text-xs text-slate-500">
                        <StatusLabel status={acc.status} />
                        <span className="font-mono tabular-nums">
                          Limit: {formatCurrency(acc.dailyLimitCents)}/day
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Latest Session Receipt Preview */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-slate-900">Latest Terminal Receipt</h2>
              {lastReceipt && (
                <button
                  type="button"
                  onClick={() => setReceiptModalTx(lastReceipt)}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 transition-colors cursor-pointer"
                >
                  Open Full Receipt
                </button>
              )}
            </div>

            {lastReceipt ? (
              <div className="text-xs font-mono tabular-nums space-y-2 text-slate-700 pt-2 border-t border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference</span>
                  <span className="font-semibold text-slate-900">{lastReceipt.referenceCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Operation</span>
                  <span>{lastReceipt.type.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount</span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(lastReceipt.amountCents)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">New Balance</span>
                  <span className="font-semibold text-teal-700">
                    {formatCurrency(lastReceipt.balanceAfterCents)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 leading-relaxed">
                Complete a withdrawal, deposit, or balance inquiry on the ATM terminal to generate
                an itemized digital receipt here.
              </p>
            )}
          </div>
        </div>
      </div>

      {receiptModalTx && (
        <ReceiptModal
          transaction={receiptModalTx}
          holderName={
            accounts.find((a) => a.id === receiptModalTx.accountId)?.holderName
          }
          onClose={() => setReceiptModalTx(null)}
        />
      )}
    </div>
  );
}
