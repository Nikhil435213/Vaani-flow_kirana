import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Mic, Search } from 'lucide-react';
import type { CustomerAccount, RiskStatus } from '../shared/types';

interface KhataLedgerViewProps {
  customers: CustomerAccount[];
  onSettleCustomer: (customerId: string, amount: number) => Promise<void>;
  onVoicePrompt: (prompt: string) => void;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function KhataLedgerView({
  customers,
  onSettleCustomer,
  onVoicePrompt,
}: KhataLedgerViewProps) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskStatus>('all');
  const [expandedId, setExpandedId] = useState<string | null>(customers[0]?.id ?? null);
  const [settleCustomerId, setSettleCustomerId] = useState<string | null>(null);
  const [settleAmount, setSettleAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const matchesRisk = riskFilter === 'all' || c.riskStatus === riskFilter;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.neighborhood.toLowerCase().includes(q) ||
        c.preferredLanguage.toLowerCase().includes(q);
      return matchesRisk && matchesQuery;
    });
  }, [customers, riskFilter, search]);

  const totalOutstanding = customers.reduce((sum, c) => sum + c.balance, 0);
  const totalLimit = customers.reduce((sum, c) => sum + c.creditLimit, 0);
  const atRiskCount = customers.filter((c) => c.riskStatus !== 'nominal').length;

  const handleSettle = async (customer: CustomerAccount) => {
    const parsed = Number(settleAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setSubmitting(true);
    try {
      await onSettleCustomer(customer.id, parsed);
      setSettleCustomerId(null);
      setSettleAmount('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Total Active Khata Receivables</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {formatInr(totalOutstanding)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across {customers.length} neighbourhood accounts
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Credit Utilization</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {totalLimit > 0 ? `${Math.round((totalOutstanding / totalLimit) * 100)}%` : '0%'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Aggregate credit ceiling {formatInr(totalLimit)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Risk Alerts Enforced by Voice</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-amber-700">
            {atRiskCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Accounts near limit or overdue &gt; 12 days
          </div>
        </div>
      </div>

      {/* Filter & Table Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, lane, or language..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'All Accounts' },
                { id: 'nominal', label: 'Nominal' },
                { id: 'warning', label: 'Near Limit' },
                { id: 'blocked', label: 'Credit Hold' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRiskFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  riskFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3">Customer</th>
                <th className="py-3 px-3">Language</th>
                <th className="py-3 px-3 text-right">Outstanding</th>
                <th className="py-3 px-3 text-right">Credit Limit</th>
                <th className="py-3 px-3 text-right">Overdue</th>
                <th className="py-3 px-3">Risk Status</th>
                <th className="py-3 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No customer accounts match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => {
                  const isExpanded = expandedId === customer.id;
                  const isSettling = settleCustomerId === customer.id;
                  return (
                    <React.Fragment key={customer.id}>
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 pl-5 pr-3">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : customer.id)}
                            className="flex items-center gap-2 text-left cursor-pointer group"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
                            )}
                            <div>
                              <div className="font-medium text-slate-900">{customer.name}</div>
                              <div className="text-xs text-slate-500">
                                {customer.neighborhood} · {customer.phone}
                              </div>
                            </div>
                          </button>
                        </td>
                        <td className="py-3.5 px-3 text-slate-600">{customer.preferredLanguage}</td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {formatInr(customer.balance)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-600">
                          {formatInr(customer.creditLimit)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-600">
                          {customer.overdueDays > 0 ? `${customer.overdueDays}d` : '0d'}
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`text-xs font-medium ${
                              customer.riskStatus === 'blocked'
                                ? 'text-red-700'
                                : customer.riskStatus === 'warning'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {customer.riskStatus === 'blocked'
                              ? 'Credit Hold'
                              : customer.riskStatus === 'warning'
                                ? 'Near Limit'
                                : 'Nominal'}
                          </span>
                          <span className="text-xs text-slate-400"> · {customer.reliabilityScore}%</span>
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onVoicePrompt(
                                  `${customer.name} ka khata check karo aur batao kitna udhaar baki hai.`
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-emerald-600 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
                            >
                              <Mic className="w-3 h-3" />
                              Ask Voice
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSettleCustomerId(isSettling ? null : customer.id);
                                setSettleAmount(String(Math.min(500, customer.balance || 500)));
                              }}
                              disabled={customer.balance <= 0}
                              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-40 whitespace-nowrap cursor-pointer"
                            >
                              Record Jama
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isSettling && (
                        <tr className="bg-emerald-50/40">
                          <td colSpan={7} className="px-5 py-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <span className="text-xs font-medium text-slate-700">
                                Record counter payment (Jama) for {customer.name}
                              </span>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={1}
                                  max={customer.balance}
                                  value={settleAmount}
                                  onChange={(e) => setSettleAmount(e.target.value)}
                                  className="w-32 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums"
                                  placeholder="Amount ₹"
                                />
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() => handleSettle(customer)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Confirm ₹{settleAmount || '0'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSettleCustomerId(null)}
                                  className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}

                      {isExpanded && (
                        <tr className="bg-slate-50/60">
                          <td colSpan={7} className="px-5 py-4">
                            <div className="text-xs font-medium text-slate-500 mb-2">
                              Recent Khata Entries · {customer.name}
                            </div>
                            <div className="divide-y divide-slate-200/70 border border-slate-200 rounded-lg bg-white">
                              {customer.transactions.map((tx) => (
                                <div
                                  key={tx.id}
                                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                                >
                                  <div>
                                    <span className="font-medium text-slate-900">
                                      {tx.itemsSummary}
                                    </span>
                                    <span className="text-slate-400">
                                      {' '}
                                      · {tx.note} · {tx.channel === 'voice' ? 'Voice Counter' : 'Manual'}
                                      {tx.language ? ` (${tx.language})` : ''}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className="text-slate-400 font-mono tabular-nums">
                                      {tx.timestamp}
                                    </span>
                                    <span
                                      className={`font-mono tabular-nums font-semibold ${
                                        tx.type === 'credit' ? 'text-amber-700' : 'text-emerald-700'
                                      }`}
                                    >
                                      {tx.type === 'credit' ? '+' : '-'}
                                      {formatInr(tx.amount)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
