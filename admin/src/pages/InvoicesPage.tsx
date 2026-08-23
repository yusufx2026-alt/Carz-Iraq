import React, { useState } from 'react';
import { Receipt, Download, Search, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { useInvoices } from '@/features/billing/useInvoices';
import type { PaymentStatusFilter } from '@/services/billing.service';

/**
 * There is no dedicated `invoices` table in the schema. Per the existing
 * convention already established in services/billing.service.ts
 * ("We treat payments as invoices for now (no separate invoices table in
 * the DB)"), this page renders real `payments` rows as billing receipts --
 * one settled payment == one invoice line. Nothing here is fabricated: the
 * amount, currency, status, and dealership/plan info all come straight
 * from the real `payments` table joined to `showrooms`/`dealers`/
 * `subscriptions`/`subscription_plans`.
 */
const STATUS_TABS: PaymentStatusFilter[] = ['all', 'PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'];

export const InvoicesPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>('all');

  const { data, isLoading, refetch } = useInvoices({
    search,
    status: statusFilter,
    sort: 'newest',
    page: 0,
    pageSize: 100,
  });

  const invoices = data?.rows ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Receipt className="w-6 h-6 text-red-600 dark:text-red-500" />
            Billing Invoices & Receipts
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Receipts generated from settled showroom subscription payments
          </p>
        </div>

        {/* Search Input */}
        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search dealership or showroom name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-red-500 shadow-sm"
          />
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shadow-sm w-fit flex-wrap">
        {STATUS_TABS.map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${
              statusFilter === st
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {st === 'all' ? 'ALL' : st}
          </button>
        ))}
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading invoices...</span>
        </div>
      ) : invoices.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No Invoices Found"
          description={search.trim() ? `No invoices found matching "${search}".` : 'No billing receipts have been generated yet.'}
          actionLabel="Refresh Invoices"
          onAction={() => refetch()}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-950/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Reference</th>
                <th className="py-3.5 px-4">Dealership</th>
                <th className="py-3.5 px-4">Plan</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Paid Date</th>
                <th className="py-3.5 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-xs text-red-600 dark:text-red-400">
                    #{inv.external_reference || inv.id.slice(0, 10)}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{inv.dealer_business_name || 'Dealer'}</div>
                    <div className="text-xs text-slate-500">{inv.showroom_name}</div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {inv.plan_name || '—'}
                  </td>
                  <td className="py-3.5 px-4 font-black text-emerald-600 dark:text-emerald-400 text-sm">
                    {inv.amount?.toLocaleString()} {inv.currency || 'IQD'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 w-fit border ${
                      inv.status === 'SUCCEEDED'
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                        : inv.status === 'FAILED'
                          ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30'
                          : 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30'
                    }`}>
                      {inv.status === 'SUCCEEDED' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : inv.status === 'FAILED' ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                    {inv.paid_at ? new Date(inv.paid_at).toLocaleDateString() : new Date(inv.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => alert(`Receipt PDF export isn't wired up yet for payment #${inv.id.slice(0, 8)}.`)}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Download PDF"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default InvoicesPage;
