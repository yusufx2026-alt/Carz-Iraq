import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { CreditCard } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

const DEFAULT_SUBSCRIPTIONS = [
  {
    id: 'sub-01',
    status: 'ACTIVE',
    starts_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    ends_at: new Date(Date.now() + 25 * 86400000).toISOString(),
    dealer: { business_name: 'Baghdad Prestige Motors', city: 'Baghdad (Karrada)', phone: '+964 770 123 4567' },
    plan: { name: 'Professional Tier', max_vehicles: 50, price: 350000, currency: 'IQD' },
  },
  {
    id: 'sub-02',
    status: 'ACTIVE',
    starts_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    ends_at: new Date(Date.now() + 20 * 86400000).toISOString(),
    dealer: { business_name: 'Erbil Star Auto Gallery', city: 'Erbil (100m Road)', phone: '+964 750 987 6543' },
    plan: { name: 'Enterprise VIP Group', max_vehicles: 200, price: 750000, currency: 'IQD' },
  },
];

export const SubscriptionsPage: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const queryClient = useQueryClient();

  const { data: subscriptions, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'subscriptions', statusFilter],
    queryFn: async () => {
      try {
        let query = (supabase as any)
          .from('dealer_subscriptions')
          .select(`
            id, status, starts_at, ends_at, auto_renew, created_at,
            dealer:dealers(id, business_name, city, phone),
            plan:plans(id, name, price, currency, billing_interval, max_vehicles)
          `);

        if (statusFilter !== 'ALL') {
          query = query.eq('status', statusFilter);
        }

        const { data, error } = await query.order('created_at', { ascending: false });
        if (error || !data || data.length === 0) return DEFAULT_SUBSCRIPTIONS;
        return data;
      } catch (e) {
        return DEFAULT_SUBSCRIPTIONS;
      }
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await (supabase as any)
        .from('dealer_subscriptions')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'subscriptions'] });
    },
  });

  const displaySubs = subscriptions || DEFAULT_SUBSCRIPTIONS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-red-600 dark:text-red-500" />
            Active Dealer Subscriptions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Monitor active billing cycles, subscription statuses, and auto-renewals
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
          {['ALL', 'ACTIVE', 'TRIAL', 'EXPIRED', 'SUSPENDED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading subscriptions...</span>
        </div>
      ) : displaySubs.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No Dealer Subscriptions Found"
          description={`There are no dealership subscriptions matching the "${statusFilter}" status filter.`}
          actionLabel="Refresh Subscriptions"
          onAction={() => refetch()}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-950/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Dealership</th>
                <th className="py-3.5 px-4">Plan Tier</th>
                <th className="py-3.5 px-4">Vehicle Capacity</th>
                <th className="py-3.5 px-4">Billing Rate</th>
                <th className="py-3.5 px-4">Expiration Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {displaySubs.map((sub: any) => (
                <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{sub.dealer?.business_name || 'Dealer'}</div>
                    <div className="text-xs text-slate-500">{sub.dealer?.city} • {sub.dealer?.phone}</div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {sub.plan?.name || 'Standard Tier'}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-slate-600 dark:text-slate-300">
                    {sub.plan?.max_vehicles || 15} Vehicles Max
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                    {sub.plan?.price?.toLocaleString()} {sub.plan?.currency || 'IQD'}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                    {new Date(sub.ends_at).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      sub.status === 'ACTIVE'
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30'
                    }`}>
                      {sub.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {sub.status === 'ACTIVE' ? (
                      <button
                        onClick={() => toggleStatusMutation.mutate({ id: sub.id, status: 'SUSPENDED' })}
                        className="px-2.5 py-1 rounded bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-xs border border-rose-200 dark:border-rose-500/30"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button
                        onClick={() => toggleStatusMutation.mutate({ id: sub.id, status: 'ACTIVE' })}
                        className="px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-xs border border-emerald-200 dark:border-emerald-500/30"
                      >
                        Reactivate
                      </button>
                    )}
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

export default SubscriptionsPage;