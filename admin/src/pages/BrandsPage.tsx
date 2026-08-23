import { Car, Edit, Plus, Trash2 } from 'lucide-react';
import React, { useState } from 'react';

import { BrandFormModal } from '@/components/brands/BrandFormModal';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/ui/dialog';
import { useBrands, useDeleteBrand } from '@/features/brands/useBrands';
import type { Brand } from '@/services/brands.service';
import { toast } from '@/stores/toastStore';

export const BrandsPage: React.FC = () => {
  const { data: brands = [], isLoading, refetch } = useBrands();
  const [formBrand, setFormBrand] = useState<Brand | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);
  const deleteMutation = useDeleteBrand();

  const runDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success('Brand Deleted', `${deleteTarget.name} has been removed.`);
        setDeleteTarget(null);
      },
      onError: (err) => {
        const message =
          err instanceof Error ? err.message : 'Could not delete brand.';
        toast.error('Delete Failed', message);
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Car className="w-6 h-6 text-red-600 dark:text-red-500" />
            Brand Management
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Manage the vehicle makes customers can search and dealers can list under
          </p>
        </div>

        <button
          onClick={() => setFormBrand(null)}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-red-600/30 w-fit"
        >
          <Plus className="w-4 h-4" /> Add Brand
        </button>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading brands...</span>
        </div>
      ) : brands.length === 0 ? (
        <EmptyState
          icon={Car}
          title="No Brands Yet"
          description="Add the vehicle makes your dealers and customers will use across the platform."
          actionLabel="Refresh"
          onAction={() => refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {brands.map((brand) => (
            <div
              key={brand.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 overflow-hidden">
                  {brand.logo_url ? (
                    <img src={brand.logo_url} alt={brand.name} className="h-full w-full object-contain p-1.5" />
                  ) : (
                    <span className="text-sm font-bold text-slate-400">
                      {brand.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    brand.is_active
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {brand.is_active ? 'Active' : 'Hidden'}
                </span>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{brand.name}</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">{brand.slug}</p>
              </div>

              <div className="flex items-center gap-3 pt-2 mt-auto border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => setFormBrand(brand)}
                  className="text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 flex items-center gap-1 pt-2"
                >
                  <Edit className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => setDeleteTarget(brand)}
                  className="text-xs font-bold text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 pt-2"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <BrandFormModal
        isOpen={formBrand !== undefined}
        onClose={() => setFormBrand(undefined)}
        brand={formBrand}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={runDelete}
        title={`Delete ${deleteTarget?.name ?? 'brand'}?`}
        description="This permanently removes the brand. If dealers already have models or vehicles under it, deletion will fail until those are removed first."
        confirmLabel="Delete"
        variant="destructive"
        loading={deleteMutation.isPending}
      />
    </div>
  );
};

export default BrandsPage;
