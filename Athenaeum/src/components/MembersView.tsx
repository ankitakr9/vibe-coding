import { useMemo, useState } from 'react';
import { Loader2, Users } from 'lucide-react';
import {
  calculateAccruedFine,
  formatCurrency,
  formatShortDate,
  getDaysOverdue,
  Loan,
  MemberProfile,
} from '../types/library';

interface MembersViewProps {
  members: MemberProfile[];
  loans: Loan[];
  currentUserId: string;
  canListAllRecords: boolean;
  loading: boolean;
  onToggleRole: (member: MemberProfile, makeAdmin: boolean) => Promise<void>;
}

export function MembersView({
  members,
  loans,
  currentUserId,
  canListAllRecords,
  loading,
  onToggleRole,
}: MembersViewProps) {
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  const memberStats = useMemo(() => {
    const map = new Map<
      string,
      { active: number; overdue: number; unpaidFine: number }
    >();
    for (const loan of loans) {
      const entry = map.get(loan.userId) || {
        active: 0,
        overdue: 0,
        unpaidFine: 0,
      };
      const fine = calculateAccruedFine(loan);
      if (loan.status === 'issued') {
        entry.active += 1;
        if (getDaysOverdue(loan.dueDate) > 0) entry.overdue += 1;
      }
      if (!loan.finePaid && fine > 0) {
        entry.unpaidFine += fine;
      }
      map.set(loan.userId, entry);
    }
    return map;
  }, [loans]);

  if (!canListAllRecords) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <h2 className="text-base font-semibold text-slate-900">
          Head Librarian access required
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          The member directory and role management controls are restricted to
          the primary library administrator account.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-12 bg-slate-100 rounded-lg" />
        ))}
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
        <Users className="w-8 h-8 text-slate-400 mx-auto" />
        <p className="text-base font-semibold text-slate-900">
          No registered members yet
        </p>
        <p className="text-sm text-slate-500">
          Members appear here automatically when they sign in to Athenaeum.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <th className="py-3 px-4">Member</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Joined</th>
              <th className="py-3 px-4 text-right">Active Loans</th>
              <th className="py-3 px-4 text-right">Unpaid Fines</th>
              <th className="py-3 px-4 text-right">Access Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {members.map((member) => {
              const stats = memberStats.get(member.uid) || {
                active: 0,
                overdue: 0,
                unpaidFine: 0,
              };
              const isSelf = member.uid === currentUserId;
              const isBusy = updatingUid === member.uid;

              return (
                <tr
                  key={member.uid}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {member.photoURL ? (
                        <img
                          src={member.photoURL}
                          alt={member.displayName}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                          {member.displayName.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-slate-900">
                          {member.displayName}
                          {isSelf ? ' (You)' : ''}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400">
                          {member.uid.slice(0, 14)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    <span
                      className={
                        member.role === 'admin'
                          ? 'font-semibold text-[#1D4ED8]'
                          : 'text-slate-600'
                      }
                    >
                      {member.role === 'admin' ? 'Librarian / Admin' : 'Member'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {formatShortDate(member.createdAt)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                    <span className="text-slate-900">{stats.active}</span>
                    {stats.overdue > 0 && (
                      <span className="text-red-700 ml-1">
                        ({stats.overdue} overdue)
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                    <span
                      className={
                        stats.unpaidFine > 0
                          ? 'text-red-700 font-medium'
                          : 'text-slate-400'
                      }
                    >
                      {formatCurrency(stats.unpaidFine)}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {isSelf ? (
                      <span className="text-xs text-slate-400">
                        Current Account
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setUpdatingUid(member.uid);
                          try {
                            await onToggleRole(member, member.role !== 'admin');
                          } finally {
                            setUpdatingUid(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
                      >
                        {isBusy && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        <span>
                          {member.role === 'admin'
                            ? 'Revoke Admin'
                            : 'Grant Admin'}
                        </span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
