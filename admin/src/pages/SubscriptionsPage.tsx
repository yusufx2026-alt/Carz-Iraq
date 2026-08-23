import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ChangePlanModal } from '@/components/billing/ChangePlanModal';
import { RecordPaymentModal } from '@/components/billing/RecordPaymentModal';
import { useSubscriptions } from '@/features/billing/useSubscriptions';
import { queryKeys } from '@/lib/queryKeys';
import { updateSubscriptionStatus } from '@/services/billing.service';
import type { Subscription, SubscriptionStatusFilter } from '@/services/billing.service';
import type { SubscriptionStatusEnum } from '@/types/database.types';

const STATUS_TABS: (SubscriptionStatusFilter)[] = [
  'all',
  'TRIALING',
  'ACTIVE',
  'PAST_DUE',
  'CANCELED',
  'EXPIRED',
];

export const SubscriptionsPage: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<SubscriptionStatusFilter>('all');
  const [changePlanTarget, setChangePlanTarget] = useState<Subscription | null>(null);
  const [recordPaymentTarget, setRecordPaymentTarget] = useState<Subscription | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useSubscriptions({
    search: '',
    status: statusFilter,
    sort: 'newest',
    page: 0,
    pageSize: 100,
  });

  const subscriptions = data?.rows ?? [];

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'SUSPEND' | 'REACTIVATE' }) =>
      updateSubscriptionStatus(id, action),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.subscriptions.all() });
    },
  });

  const isActiveLike = (status: SubscriptionStatusEnum) =>
    status === 'ACTIVE' || status === 'TRIALING';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-red-600 dark:text-red-500" />
            Showroom Subscriptions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Monitor active billing cycles, subscription statuses, and renewals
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
          <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading subscriptions...</span>
        </div>
      ) : subscriptions.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No Subscriptions Found"
          description={`There are no showroom subscriptions matching the "${statusFilter}" status filter.`}
          actionLabel="Refresh Subscriptions"
          onAction={() => refetch()}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-950/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Dealership / Showroom</th>
                <th className="py-3.5 px-4">Plan Tier</th>
                <th className="py-3.5 px-4">Listing Capacity</th>
                <th className="py-3.5 px-4">Billing Rate</th>
                <th className="py-3.5 px-4">Period End</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {subscriptions.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{sub.dealer_business_name || 'Dealer'}</div>
                    <div className="text-xs text-slate-500">{sub.showroom_name || 'Showroom'}</div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {sub.plan_name || 'Standard Tier'}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-slate-600 dark:text-slate-300">
                    {sub.plan_max_active_listings != null ? `${sub.plan_max_active_listings} Listings Max` : 'Unlimited'}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                    {sub.plan_price_amount != null
                      ? `${sub.plan_price_amount.toLocaleString()} ${sub.plan_price_currency || 'IQD'}`
                      : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                    {sub.current_period_end ? new Date(sub.current_period_end).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      isActiveLike(sub.status)
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30'
                    }`}>
                      {sub.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        onClick={() => setChangePlanTarget(sub)}
                        className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs border border-slate-200 dark:border-slate-700"
                      >
                        Change Plan
                      </button>
                      <button
                        onClick={() => setRecordPaymentTarget(sub)}
                        className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs border border-slate-200 dark:border-slate-700"
                      >
                        Record Payment
                      </button>
                      {isActiveLike(sub.status) ? (
                        <button
                          onClick={() => toggleStatusMutation.mutate({ id: sub.id, action: 'SUSPEND' })}
                          disabled={toggleStatusMutation.isPending}
                          className="px-2.5 py-1 rounded bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-xs border border-rose-200 dark:border-rose-500/30"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          onClick={() => toggleStatusMutation.mutate({ id: sub.id, action: 'REACTIVATE' })}
                          disabled={toggleStatusMutation.isPending}
                          className="px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-xs border border-emerald-200 dark:border-emerald-500/30"
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ChangePlanModal
        isOpen={changePlanTarget !== null}
        onClose={() => setChangePlanTarget(null)}
        showroomId={changePlanTarget?.showroom_id ?? null}
        currentPlanId={changePlanTarget?.plan_id}
      />
      <RecordPaymentModal
        isOpen={recordPaymentTarget !== null}
        onClose={() => setRecordPaymentTarget(null)}
        showroomId={recordPaymentTarget?.showroom_id ?? null}
        subscriptionId={recordPaymentTarget?.id ?? null}
        defaultAmount={recordPaymentTarget?.plan_price_amount}
        defaultCurrency={recordPaymentTarget?.plan_price_currency}
      />
    </div>
  );
};

export default SubscriptionsPage;
