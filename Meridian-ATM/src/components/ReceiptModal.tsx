import { Download, Printer, X } from 'lucide-react';
import { formatAccountNumber, formatCurrency, formatTimestamp } from '../lib/crypto';
import type { AtmTransaction } from '../types/atm';

interface ReceiptModalProps {
  transaction: AtmTransaction;
  holderName?: string;
  onClose: () => void;
}

export function downloadReceiptText(transaction: AtmTransaction, holderName?: string) {
  const isDebit =
    transaction.type === 'WITHDRAWAL' ||
    (transaction.type === 'ADMIN_ADJUSTMENT' &&
      transaction.balanceAfterCents < transaction.balanceBeforeCents);
  const amountPrefix =
    transaction.type === 'BALANCE_INQUIRY' ? '' : isDebit ? '-' : '+';

  const lines = [
    '========================================',
    '          MERIDIAN BANK ATM             ',
    '         TRANSACTION RECEIPT            ',
    '========================================',
    `Terminal ID:    ${transaction.terminalId}`,
    `Reference:      ${transaction.referenceCode}`,
    `Date & Time:    ${formatTimestamp(transaction.createdAt)}`,
    '----------------------------------------',
    ...(holderName ? [`Cardholder:     ${holderName}`] : []),
    `Account:        ${formatAccountNumber(transaction.accountNumber, true)}`,
    `Operation:      ${transaction.type.replace('_', ' ')}`,
    `Amount:         ${amountPrefix}${formatCurrency(transaction.amountCents)}`,
    '----------------------------------------',
    `Previous Bal:   ${formatCurrency(transaction.balanceBeforeCents)}`,
    `Available Bal:  ${formatCurrency(transaction.balanceAfterCents)}`,
    `Details:        ${transaction.memo}`,
    '========================================',
    '   Retain this receipt for your records ',
    '========================================',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `meridian-receipt-${transaction.referenceCode}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ReceiptModal({ transaction, holderName, onClose }: ReceiptModalProps) {
  const isDebit =
    transaction.type === 'WITHDRAWAL' ||
    (transaction.type === 'ADMIN_ADJUSTMENT' &&
      transaction.balanceAfterCents < transaction.balanceBeforeCents);
  const sign = transaction.type === 'BALANCE_INQUIRY' ? '' : isDebit ? '-' : '+';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-dialog-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="receipt-dialog-title" className="text-base font-semibold text-slate-900">
            ATM Transaction Receipt
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 bg-[#F6F7F9]">
          <div
            id="atm-printable-receipt"
            className="bg-white border border-slate-200 rounded-lg p-6 font-mono text-xs text-slate-800 space-y-4"
          >
            <div className="text-center border-b border-dashed border-slate-300 pb-4">
              <div className="font-sans text-base font-bold text-slate-900 tracking-tight">
                Meridian Bank
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Terminal {transaction.terminalId} · Customer Copy
              </div>
            </div>

            <div className="space-y-2 tabular-nums">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Reference</span>
                <span className="font-semibold text-slate-900">{transaction.referenceCode}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Timestamp</span>
                <span className="text-slate-900 text-right">
                  {formatTimestamp(transaction.createdAt)}
                </span>
              </div>
              {holderName && (
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Cardholder</span>
                  <span className="text-slate-900 text-right">{holderName}</span>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Account</span>
                <span className="text-slate-900">
                  {formatAccountNumber(transaction.accountNumber, true)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Operation</span>
                <span className="font-semibold text-slate-900">
                  {transaction.type.replace('_', ' ')}
                </span>
              </div>
            </div>

            <div className="border-t border-b border-dashed border-slate-300 py-3 space-y-2 tabular-nums">
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-600">Amount</span>
                <span
                  className={`font-bold ${
                    transaction.type === 'BALANCE_INQUIRY'
                      ? 'text-slate-900'
                      : isDebit
                        ? 'text-red-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {sign}
                  {formatCurrency(transaction.amountCents)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Balance Before</span>
                <span className="text-slate-700">
                  {formatCurrency(transaction.balanceBeforeCents)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Available Balance</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(transaction.balanceAfterCents)}
                </span>
              </div>
            </div>

            <div>
              <div className="text-[11px] text-slate-500 mb-1">Memo</div>
              <div className="text-slate-800 break-words">{transaction.memo}</div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => downloadReceiptText(transaction, holderName)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download (.txt)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
