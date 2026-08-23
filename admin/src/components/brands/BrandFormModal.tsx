import { UploadCloud, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useCreateBrand, useUpdateBrand, useUploadBrandLogo } from '@/features/brands/useBrands';
import type { Brand } from '@/services/brands.service';
import { toast } from '@/stores/toastStore';

interface BrandFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  brand?: Brand | null;
}

interface FormState {
  name: string;
  slug: string;
  logo_url: string;
  is_active: boolean;
}

const EMPTY_FORM: FormState = { name: '', slug: '', logo_url: '', is_active: true };

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function BrandFormModal({ isOpen, onClose, brand }: BrandFormModalProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const createMutation = useCreateBrand();
  const updateMutation = useUpdateBrand();
  const uploadMutation = useUploadBrandLogo();

  useEffect(() => {
    if (brand) {
      setForm({
        name: brand.name,
        slug: brand.slug,
        logo_url: brand.logo_url ?? '',
        is_active: brand.is_active,
      });
      setSlugTouched(true);
    } else {
      setForm(EMPTY_FORM);
      setSlugTouched(false);
    }
  }, [brand, isOpen]);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleLogoFile = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File too large', 'Brand logos should be under 2MB.');
      return;
    }

    try {
      const publicUrl = await uploadMutation.mutateAsync(file);
      setForm((prev) => ({ ...prev, logo_url: publicUrl }));
      toast.success('Upload complete', 'Logo uploaded.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not upload logo.';
      toast.error('Upload failed', message);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.name.trim() || !form.slug.trim()) {
      toast.error('Validation Error', 'Name and slug are required.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      logo_url: form.logo_url.trim() || null,
      is_active: form.is_active,
    };

    if (brand) {
      updateMutation.mutate(
        { id: brand.id, updates: payload },
        {
          onSuccess: () => {
            toast.success('Brand Updated', `${payload.name} has been updated.`);
            onClose();
          },
          onError: (err) => {
            const message = err instanceof Error ? err.message : 'Could not update brand.';
            toast.error('Update Failed', message);
          },
        },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          toast.success('Brand Created', `${payload.name} has been added.`);
          onClose();
        },
        onError: (err) => {
          const message = err instanceof Error ? err.message : 'Could not create brand.';
          toast.error('Creation Failed', message);
        },
      });
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={brand ? 'Edit Brand' : 'Add Brand'}
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Name *"
          value={form.name}
          onChange={(e) => {
            const name = e.target.value;
            setForm((prev) => ({
              ...prev,
              name,
              slug: slugTouched ? prev.slug : slugify(name),
            }));
          }}
          placeholder="e.g. Toyota"
          required
        />

        <Input
          label="Slug *"
          value={form.slug}
          onChange={(e) => {
            setSlugTouched(true);
            setForm({ ...form, slug: slugify(e.target.value) });
          }}
          placeholder="e.g. toyota"
          required
        />

        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-foreground">Logo</label>
          {form.logo_url ? (
            <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/30">
              <img src={form.logo_url} alt="" className="h-full w-full object-contain p-2" />
              <button
                type="button"
                onClick={() => setForm({ ...form, logo_url: '' })}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <label className="flex h-24 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/30 p-3 hover:bg-muted/60">
              {uploadMutation.isPending ? (
                <span className="text-xs font-semibold text-muted-foreground">Uploading…</span>
              ) : (
                <>
                  <UploadCloud className="h-6 w-6 text-primary" />
                  <span className="mt-1 text-xs font-bold text-foreground">Upload Logo</span>
                  <span className="text-[10px] text-muted-foreground">SVG, PNG, JPG, WebP</span>
                </>
              )}
              <input
                type="file"
                accept="image/*,.svg"
                className="hidden"
                disabled={uploadMutation.isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleLogoFile(file);
                  e.target.value = '';
                }}
              />
            </label>
          )}
          <Input
            placeholder="Or paste direct logo URL"
            value={form.logo_url}
            onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
          />
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            className="h-4 w-4 rounded border-input"
          />
          Active (visible in the app)
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" loading={isSaving}>
            {brand ? 'Save Changes' : 'Add Brand'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
