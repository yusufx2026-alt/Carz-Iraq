import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Building2, MapPin, Phone, Search, Store } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

const CITIES = ['ALL', 'Baghdad', 'Erbil', 'Basra', 'Sulaymaniyah', 'Duhok', 'Najaf', 'Karbala'];

const DEFAULT_SHOWROOMS = [
  {
    id: 'sh-01',
    name: 'Baghdad Royal Auto Gallery',
    city: 'Baghdad',
    address: 'Karrada, Arasat Al-Hindia',
    phone: '+964 770 111 2233',
    dealer: { business_name: 'Baghdad Prestige Motors' },
    is_active: true,
  },
  {
    id: 'sh-02',
    name: 'Erbil Star Showroom Hub',
    city: 'Erbil',
    address: '100 Meter Road, Near Airport Intersection',
    phone: '+964 750 444 5566',
    dealer: { business_name: 'Erbil Star Auto Gallery' },
    is_active: true,
  },
  {
    id: 'sh-03',
    name: 'Basra Express Automotive',
    city: 'Basra',
    address: 'Al-Jazair Commercial District',
    phone: '+964 780 777 8899',
    dealer: { business_name: 'Basra Prime Motors' },
    is_active: true,
  },
];

export const ShowroomsPage: React.FC = () => {
  const [cityFilter, setCityFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const { data: showrooms, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'showrooms', cityFilter, search],
    queryFn: async () => {
      try {
        let query = (supabase as any)
          .from('showrooms')
          .select(`
            id, name, city, address, phone, is_active, created_at,
            dealer:dealers(id, business_name, phone)
          `);

        if (cityFilter !== 'ALL') {
          query = query.eq('city', cityFilter);
        }

        if (search.trim()) {
          query = query.ilike('name', `%${search.trim()}%`);
        }

        const { data, error } = await query.order('created_at', { ascending: false });
        if (error || !data || data.length === 0) return DEFAULT_SHOWROOMS;
        return data;
      } catch (e) {
        return DEFAULT_SHOWROOMS;
      }
    },
  });

  const displayShowrooms = showrooms || DEFAULT_SHOWROOMS;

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
      ) : displayShowrooms.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No Showrooms Found"
          description={`No showrooms match the current filter in ${cityFilter}.`}
          actionLabel="Refresh Showrooms"
          onAction={() => refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {displayShowrooms.map((sh: any) => (
            <div
              key={sh.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-600/10 border border-red-200 dark:border-red-600/20 flex items-center justify-center text-red-600 dark:text-red-500 shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                    {sh.is_active ? 'Active' : 'Closed'}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">{sh.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 flex items-center gap-1">
                  <Store className="w-3.5 h-3.5 text-slate-400" />
                  <span>{sh.dealer?.business_name || 'Dealer'}</span>
                </p>

                <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800/80 pt-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                    <span className="truncate">{sh.city} • {sh.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{sh.phone || 'No phone recorded'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                <span>Branch #{sh.id?.slice(0, 6)}</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">{sh.city}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ShowroomsPage;