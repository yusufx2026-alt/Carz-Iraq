import React, { useState } from 'react';
import { DollarSign, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { usePayments } from '@/features/billing/usePayments';
import type { PaymentStatusFilter } from '@/services/billing.service';

const STATUS_TABS: PaymentStatusFilter[] = ['all', 'PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'];

export const PaymentsPage: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>('all');

  const { data, isLoading, refetch } = usePayments({
    search: '',
    status: statusFilter,
    sort: 'newest',
    page: 0,
    pageSize: 100,
  });

  const payments = data?.rows ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Financial Payments & Transactions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Settlement history for showroom subscription payments
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shadow-sm flex-wrap">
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
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span>Loading transactions...</span>
        </div>
      ) : payments.length === 0 ? (
        <EmptyState
          icon={DollarSign}
          title="No Payment Records Found"
          description={`No financial transactions match the selected filter "${statusFilter}".`}
          actionLabel="Refresh Transactions"
          onAction={() => refetch()}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-950/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Reference</th>
                <th className="py-3.5 px-4">Dealership</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Paid At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {payments.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                    #{tx.external_reference || tx.id.slice(0, 10)}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{tx.dealer_business_name || 'Dealer'}</div>
                    <div className="text-xs text-slate-500">{tx.showroom_name}</div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                      {tx.method}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-black text-emerald-600 dark:text-emerald-400 text-base">
                    {tx.amount?.toLocaleString()} {tx.currency || 'IQD'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      tx.status === 'SUCCEEDED'
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                        : tx.status === 'FAILED'
                          ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30'
                          : 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30'
                    }`}>
                      {tx.status === 'SUCCEEDED' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : tx.status === 'FAILED' ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {tx.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right text-xs text-slate-500 dark:text-slate-400">
                    {tx.paid_at ? new Date(tx.paid_at).toLocaleString() : new Date(tx.created_at).toLocaleString()}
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

export default PaymentsPage;
