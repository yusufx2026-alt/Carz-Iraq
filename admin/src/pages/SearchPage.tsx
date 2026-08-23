import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import {
  Search,
  Car,
  Store,
  Building2,
  Users,
  FileQuestion,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

interface SearchResultItem {
  id: string;
  type: 'vehicle' | 'dealer' | 'showroom' | 'user' | 'carRequest';
  title: string;
  subtitle: string;
  badge?: string;
  path: string;
}

type SearchFilter = 'all' | 'vehicles' | 'dealers' | 'showrooms' | 'users' | 'carRequests';

/**
 * Global search across the real schema: `cars` (not `vehicles`), `dealers`,
 * `showrooms`, `profiles`, and `car_requests`, each queried with their real
 * column names. Enum columns (e.g. `status`, `verification_status`) are
 * never passed through `.ilike()` -- Postgres enum types don't support the
 * ILIKE operator, so filtering on them here would make the query error on
 * every request. Every query result stays defensively `if (xData)`-guarded
 * before use, so a genuine query error still degrades to "no results" for
 * that entity rather than throwing.
 */
interface VehicleSearchRow {
  id: string;
  year: number | null;
  price_amount: number | null;
  vin: string | null;
  status: string | null;
  brand: { name: string | null } | null;
  model: { name: string | null } | null;
}

interface DealerSearchRow {
  id: string;
  business_name: string | null;
  verification_status: string | null;
}

interface ShowroomSearchRow {
  id: string;
  name: string | null;
  status: string | null;
}

interface UserSearchRow {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
}

interface CarRequestSearchRow {
  id: string;
  governorate: string | null;
  max_price: number | null;
  status: string | null;
  description: string | null;
}

export const SearchPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SearchFilter>('all');
  const navigate = useNavigate();

  const { data: results, isLoading } = useQuery({
    queryKey: ['admin', 'globalSearch', query],
    queryFn: async (): Promise<SearchResultItem[]> => {
      const q = query.trim();
      if (!q) return [];

      const searchItems: SearchResultItem[] = [];

      try {
        // 1. Search Vehicles
        const { data: vehiclesData } = await supabase
          .from('cars')
          .select('id, year, price_amount, vin, status, brand:brands(name), model:models(name)')
          .ilike('vin', `%${q}%`)
          .limit(5);

        if (vehiclesData) {
          (vehiclesData as unknown as VehicleSearchRow[]).forEach((v) => {
            const brand = v.brand?.name || '';
            const model = v.model?.name || '';
            const name = `${brand} ${model}`.trim() || 'Vehicle';
            searchItems.push({
              id: v.id,
              type: 'vehicle',
              title: `${name} (${v.year || 'N/A'})`,
              subtitle: `VIN: ${v.vin || 'N/A'} • ${v.price_amount ? `${v.price_amount.toLocaleString()} IQD` : ''}`,
              badge: v.status ?? undefined,
              path: `/vehicles/${v.id}`,
            });
          });
        }

        // 2. Search Dealers
        const { data: dealersData } = await supabase
          .from('dealers')
          .select('id, business_name, verification_status')
          .ilike('business_name', `%${q}%`)
          .limit(5);

        if (dealersData) {
          (dealersData as unknown as DealerSearchRow[]).forEach((d) => {
            searchItems.push({
              id: d.id,
              type: 'dealer',
              title: d.business_name || 'Dealership',
              subtitle: 'Dealer Account',
              badge: d.verification_status ?? undefined,
              path: `/dealers/${d.id}`,
            });
          });
        }

        // 3. Search Showrooms
        const { data: showroomsData } = await supabase
          .from('showrooms')
          .select('id, name, status')
          .ilike('name', `%${q}%`)
          .limit(5);

        if (showroomsData) {
          (showroomsData as unknown as ShowroomSearchRow[]).forEach((s) => {
            searchItems.push({
              id: s.id,
              type: 'showroom',
              title: s.name || 'Showroom Gallery',
              subtitle: 'Showroom',
              badge: s.status ?? undefined,
              path: `/showrooms`,
            });
          });
        }

        // 4. Search Users
        const { data: usersData } = await supabase
          .from('profiles')
          .select('id, full_name, email, phone, role')
          .or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`)
          .limit(5);

        if (usersData) {
          (usersData as unknown as UserSearchRow[]).forEach((u) => {
            searchItems.push({
              id: u.id,
              type: 'user',
              title: u.full_name || u.email || 'User Account',
              subtitle: `${u.email || ''} • ${u.phone || ''}`,
              badge: u.role ?? undefined,
              path: `/users/${u.id}`,
            });
          });
        }

        // 5. Search Car Requests
        const { data: requestsData } = await supabase
          .from('car_requests')
          .select('id, governorate, max_price, status, description')
          .or(`governorate.ilike.%${q}%,description.ilike.%${q}%`)
          .limit(5);

        if (requestsData) {
          (requestsData as unknown as CarRequestSearchRow[]).forEach((r) => {
            searchItems.push({
              id: r.id,
              type: 'carRequest',
              title: `Car Request #${r.id.slice(0, 8)} (${r.governorate || 'Iraq'})`,
              subtitle: `Budget: ${r.max_price ? `${r.max_price.toLocaleString()} IQD` : 'Open'} • ${r.description || ''}`,
              badge: r.status ?? undefined,
              path: `/car-requests`,
            });
          });
        }
      } catch (err) {
        console.error('Search query error:', err);
      }

      return searchItems;
    },
    enabled: query.trim().length > 1,
  });

  const filteredResults = (results || []).filter((item) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'vehicles') return item.type === 'vehicle';
    if (activeFilter === 'dealers') return item.type === 'dealer';
    if (activeFilter === 'showrooms') return item.type === 'showroom';
    if (activeFilter === 'users') return item.type === 'user';
    if (activeFilter === 'carRequests') return item.type === 'carRequest';
    return true;
  });

  const getIcon = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'vehicle':
        return <Car className="w-5 h-5 text-blue-500 dark:text-blue-400" />;
      case 'dealer':
        return <Store className="w-5 h-5 text-purple-500 dark:text-purple-400" />;
      case 'showroom':
        return <Building2 className="w-5 h-5 text-amber-500 dark:text-amber-400" />;
      case 'user':
        return <Users className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />;
      case 'carRequest':
        return <FileQuestion className="w-5 h-5 text-rose-500 dark:text-rose-400" />;
    }
  };

  return (
    <div className="space-y-6 p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Search className="w-6 h-6 text-red-600 dark:text-red-500" />
          Global Platform Search
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Instantly look up vehicles by VIN, dealerships, customers, showrooms, and buyer requests
        </p>
      </div>

      {/* Search Input Box */}
      <div className="relative">
        <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
        <input
          type="text"
          autoFocus
          placeholder="Search by VIN, vehicle model, dealer name, email, city, or phone..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-12 pr-12 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 shadow-sm transition-all"
        />
        {isLoading && (
          <Loader2 className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-red-500 animate-spin" />
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        {(
          [
            { key: 'all', label: 'All Results' },
            { key: 'vehicles', label: 'Vehicles' },
            { key: 'dealers', label: 'Dealers' },
            { key: 'showrooms', label: 'Showrooms' },
            { key: 'users', label: 'Users' },
            { key: 'carRequests', label: 'Car Requests' },
          ] satisfies { key: SearchFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl font-semibold transition-all shrink-0 ${
              activeFilter === tab.key
                ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Results List */}
      {query.trim().length <= 1 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-8 shadow-sm">
          <Search className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Type at least 2 characters</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Search cross-references all database entities simultaneously.
          </p>
        </div>
      ) : filteredResults.length === 0 && !isLoading ? (
        <EmptyState
          icon={Search}
          title={`No results found for "${query}"`}
          description="Try checking for typos or searching by another identifier (e.g. phone number, VIN, or city)."
        />
      ) : (
        <div className="space-y-2.5">
          {filteredResults.map((item) => (
            <div
              key={`${item.type}-${item.id}`}
              onClick={() => navigate(item.path)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 p-4 rounded-xl flex items-center justify-between cursor-pointer transition-all group shadow-sm hover:shadow-md"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 flex items-center justify-center shrink-0">
                  {getIcon(item.type)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.title}</h4>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{item.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-slate-400 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                <span className="text-xs font-semibold hidden md:inline">Open Record</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchPage;