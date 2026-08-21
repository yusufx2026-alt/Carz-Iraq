import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Layers, CheckCircle, Plus, Edit } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

const DEFAULT_PLANS = [
  {
    id: 'p-starter',
    name: 'Starter Showroom Tier',
    description: 'Entry plan for independent dealerships and single galleries',
    price: 150000,
    currency: 'IQD',
    billing_interval: 'monthly',
    max_vehicles: 15,
    max_showrooms: 1,
    max_branches: 1,
    is_active: true,
  },
  {
    id: 'p-pro',
    name: 'Professional Dealer Tier',
    description: 'Designed for expanding dealerships with multi-showroom branches',
    price: 350000,
    currency: 'IQD',
    billing_interval: 'monthly',
    max_vehicles: 50,
    max_showrooms: 2,
    max_branches: 3,
    is_active: true,
  },
  {
    id: 'p-enterprise',
    name: 'Enterprise VIP Group',
    description: 'Maximum vehicle volume, lead generation matching & top placement',
    price: 750000,
    currency: 'IQD',
    billing_interval: 'monthly',
    max_vehicles: 200,
    max_showrooms: 5,
    max_branches: 10,
    is_active: true,
  },
];

export const PlansPage: React.FC = () => {
  const { data: plans, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'plans'],
    queryFn: async () => {
      try {
        const { data, error } = await (supabase as any)
          .from('plans')
          .select('*')
          .order('price', { ascending: true });
        if (error || !data || data.length === 0) return DEFAULT_PLANS;
        return data;
      } catch (e) {
        return DEFAULT_PLANS;
      }
    },
  });

  const displayPlans = plans && plans.length > 0 ? plans : DEFAULT_PLANS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-6 h-6 text-red-600 dark:text-red-500" />
            Subscription Plans & Monetization
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Configure dealership tiers, vehicle listing limits, and billing intervals
          </p>
        </div>

        <button
          onClick={() => alert('Create Plan Modal')}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-red-600/30 w-fit"
        >
          <Plus className="w-4 h-4" /> Create New Tier
        </button>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading subscription tiers...</span>
        </div>
      ) : displayPlans.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No Subscription Plans Available"
          description="There are currently no active monetization plans configured for Carz Iraq dealerships."
          actionLabel="Refresh Plans"
          onAction={() => refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {displayPlans.map((plan: any) => (
            <div
              key={plan.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-red-600 to-rose-500" />

              <div>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{plan.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{plan.description}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                    {plan.is_active ? 'Active' : 'Draft'}
                  </span>
                </div>

                <div className="py-4 border-y border-slate-100 dark:border-slate-800 my-4">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-slate-900 dark:text-white">{plan.price?.toLocaleString()}</span>
                    <span className="text-xs font-semibold text-red-600 dark:text-red-500 uppercase">{plan.currency || 'IQD'}</span>
                    <span className="text-xs text-slate-500">/ {plan.billing_interval || 'monthly'}</span>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Up to <strong className="text-slate-900 dark:text-white">{plan.max_vehicles}</strong> Vehicle Listings</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Up to <strong className="text-slate-900 dark:text-white">{plan.max_showrooms || 1}</strong> Showroom Galleries</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Up to <strong className="text-slate-900 dark:text-white">{plan.max_branches || 2}</strong> City Branches</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Direct Customer Lead Matching</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">Plan #{plan.id?.slice(0, 8)}</span>
                <button className="text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 flex items-center gap-1">
                  <Edit className="w-3.5 h-3.5" /> Edit Tier
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PlansPage;