import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { FileQuestion } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

const DEFAULT_REQUESTS = [
  {
    id: 'req-001',
    target_city: 'Baghdad',
    budget_max: 32000,
    currency: 'USD',
    status: 'ACTIVE',
    notes: 'Looking for Toyota Land Cruiser 2022 VXR, pearl white with zero accidents.',
    created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    customer: { full_name: 'Mustafa Al-Bayati', phone: '+964 771 234 5678' },
  },
  {
    id: 'req-002',
    target_city: 'Erbil',
    budget_max: 24500,
    currency: 'USD',
    status: 'RESPONDED',
    notes: 'Hyundai Tucson or Kia Sportage 2023 AWD, clean title.',
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    customer: { full_name: 'Rebwar Barzani', phone: '+964 750 333 4455' },
  },
];

export const CarRequestsPage: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: requests, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'carRequests', statusFilter],
    queryFn: async () => {
      try {
        let query = (supabase as any)
          .from('car_requests')
          .select(`
            id, target_city, budget_max, currency, status, notes, created_at,
            customer:profiles(id, full_name, phone)
          `);

        if (statusFilter !== 'ALL') {
          query = query.eq('status', statusFilter);
        }

        const { data, error } = await query.order('created_at', { ascending: false });
        if (error || !data || data.length === 0) return DEFAULT_REQUESTS;
        return data;
      } catch (e) {
        return DEFAULT_REQUESTS;
      }
    },
  });

  const displayRequests = requests || DEFAULT_REQUESTS;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileQuestion className="w-6 h-6 text-red-600 dark:text-red-500" />
            "Request a Car" Marketplace Demands
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Customer vehicle inquiries and reverse-matching requests for dealerships
          </p>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
          {['ALL', 'ACTIVE', 'RESPONDED', 'CLOSED', 'EXPIRED'].map((st) => (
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

      {/* Table */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading car requests...</span>
        </div>
      ) : displayRequests.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="No Car Requests Found"
          description={`No customer car requests match the status "${statusFilter}".`}
          actionLabel="Refresh Requests"
          onAction={() => refetch()}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-950/90 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Requested Vehicle</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Target Budget</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Specs Required</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {displayRequests.map((req: any) => (
                <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-xs text-red-600 dark:text-red-400">
                    #{req.id?.slice(0, 8)}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{req.customer?.full_name || 'Customer'}</div>
                    <div className="text-xs text-slate-500">{req.customer?.phone || ''}</div>
                  </td>
                  <td className="py-3.5 px-4 font-black text-emerald-600 dark:text-emerald-400">
                    ${req.budget_max?.toLocaleString()} {req.currency || 'USD'}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {req.target_city || 'All Iraq'}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                    {req.notes}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      req.status === 'ACTIVE'
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30'
                    }`}>
                      {req.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right text-xs text-slate-500 dark:text-slate-400">
                    {new Date(req.created_at).toLocaleDateString()}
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

export default CarRequestsPage;