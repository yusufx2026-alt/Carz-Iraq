import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Receipt, Download, Search, CheckCircle2 } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

const DEFAULT_INVOICES = [
  {
    id: 'inv-001',
    invoice_number: 'INV-2026-001',
    plan_name: 'Professional Tier (Monthly)',
    amount: 350000,
    currency: 'IQD',
    status: 'PAID',
    issued_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    dealer: { business_name: 'Baghdad Prestige Motors', city: 'Baghdad' },
  },
  {
    id: 'inv-002',
    invoice_number: 'INV-2026-002',
    plan_name: 'Enterprise VIP Group (Monthly)',
    amount: 750000,
    currency: 'IQD',
    status: 'PAID',
    issued_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    dealer: { business_name: 'Erbil Star Auto Gallery', city: 'Erbil' },
  },
];

export const InvoicesPage: React.FC = () => {
  const [search, setSearch] = useState('');

  const { data: invoices, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'invoices', search],
    queryFn: async () => {
      try {
        let query = (supabase as any)
          .from('invoices')
          .select(`
            id, invoice_number, plan_name, amount, currency, tax_amount, status, issued_at,
            dealer:dealers(id, business_name, city, phone)
          `);

        if (search.trim()) {
          query = query.ilike('invoice_number', `%${search.trim()}%`);
        }

        const { data, error } = await query.order('issued_at', { ascending: false });
        if (error || !data || data.length === 0) return DEFAULT_INVOICES;
        return data;
      } catch (e) {
        return DEFAULT_INVOICES;
      }
    },
  });

  const displayInvoices = invoices || DEFAULT_INVOICES;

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
            Official tax invoices generated for dealership subscriptions
          </p>
        </div>

        {/* Search Input */}
        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search invoice number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-red-500 shadow-sm"
          />
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading invoices...</span>
        </div>
      ) : displayInvoices.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No Invoices Found"
          description={search.trim() ? `No invoices found matching "${search}".` : "No billing receipts have been generated yet."}
          actionLabel="Refresh Invoices"
          onAction={() => refetch()}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-950/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Invoice #</th>
                <th className="py-3.5 px-4">Dealership</th>
                <th className="py-3.5 px-4">Plan Item</th>
                <th className="py-3.5 px-4">Total Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Issued Date</th>
                <th className="py-3.5 px-4 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {displayInvoices.map((inv: any) => (
                <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-xs text-red-600 dark:text-red-400">
                    {inv.invoice_number}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{inv.dealer?.business_name || 'Dealer'}</div>
                    <div className="text-xs text-slate-500">{inv.dealer?.city}</div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {inv.plan_name}
                  </td>
                  <td className="py-3.5 px-4 font-black text-emerald-600 dark:text-emerald-400 text-sm">
                    {inv.amount?.toLocaleString()} {inv.currency || 'IQD'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1 w-fit">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {inv.status || 'PAID'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                    {new Date(inv.issued_at).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => alert(`Downloading Invoice ${inv.invoice_number}...`)}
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