import React, { useMemo, useState } from 'react';
import { Building2, MapPin, Phone, Search, Star, Store } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { useShowrooms } from '@/features/showrooms/useShowrooms';
import type { ShowroomStatusEnum } from '@/types/database.types';

const CITIES = ['ALL', 'Baghdad', 'Erbil', 'Basra', 'Sulaymaniyah', 'Duhok', 'Najaf', 'Karbala'];

const STATUS_STYLES: Record<ShowroomStatusEnum, string> = {
  DRAFT: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  PENDING_REVIEW: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/20',
  APPROVED: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20',
  REJECTED: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/20',
  SUSPENDED: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/20',
};

export const ShowroomsPage: React.FC = () => {
  const [cityFilter, setCityFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const { data, isLoading, refetch } = useShowrooms({
    search,
    status: 'all',
    sort: 'newest',
    page: 0,
    pageSize: 200,
  });

  const showrooms = useMemo(() => {
    const allShowrooms = data?.rows ?? [];
    if (cityFilter === 'ALL') return allShowrooms;
    return allShowrooms.filter((sh) => sh.branch_governorate === cityFilter);
  }, [data, cityFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-red-600 dark:text-red-500" />
            Showrooms & Galleries
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Verified dealer locations, branches, and exhibition hubs across Iraq
          </p>
        </div>

        {/* City Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {CITIES.map((city) => (
            <button
              key={city}
              onClick={() => setCityFilter(city)}
              className={`px-3.5 py-1.5 rounded-xl font-semibold transition-all shrink-0 ${
                cityFilter === city
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
        <input
          type="text"
          placeholder="Search showroom name or gallery..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-red-500 shadow-sm"
        />
      </div>

      {/* Showroom Cards */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading showrooms...</span>
        </div>
      ) : showrooms.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No Showrooms Found"
          description={`No showrooms match the current filter in ${cityFilter}.`}
          actionLabel="Refresh Showrooms"
          onAction={() => refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {showrooms.map((sh) => (
            <div
              key={sh.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-600/10 border border-red-200 dark:border-red-600/20 flex items-center justify-center text-red-600 dark:text-red-500 shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${STATUS_STYLES[sh.status]}`}>
                    {sh.status}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">{sh.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 flex items-center gap-1">
                  <Store className="w-3.5 h-3.5 text-slate-400" />
                  <span>{sh.dealer_business_name || 'Dealer'}</span>
                </p>

                <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800/80 pt-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                    <span className="truncate">
                      {sh.branch_governorate || 'No branch on file'}
                      {sh.branch_address_line ? ` • ${sh.branch_address_line}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{sh.phone || 'No phone recorded'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>{sh.rating_average?.toFixed(1) ?? '0.0'} rating</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                <span>#{sh.id?.slice(0, 6)}</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">{sh.branch_governorate || '—'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ShowroomsPage;
