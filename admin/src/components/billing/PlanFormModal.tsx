import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCreatePlan, useUpdatePlan } from '@/features/billing/usePlanMutations';
import type { SubscriptionPlan } from '@/services/billing.service';

interface PlanFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan?: SubscriptionPlan | null;
}

interface FormState {
  code: string;
  name: string;
  description: string;
  price_amount: string;
  price_currency: string;
  billing_interval: 'MONTHLY' | 'YEARLY';
  max_active_listings: string;
  max_branches: string;
  max_staff: string;
  is_active: boolean;
}

const EMPTY_FORM: FormState = {
  code: '',
  name: '',
  description: '',
  price_amount: '0',
  price_currency: 'USD',
  billing_interval: 'MONTHLY',
  max_active_listings: '',
  max_branches: '',
  max_staff: '',
  is_active: true,
};

/** Empty string means "unlimited" (max_active_listings/max_branches/max_staff are all nullable = unlimited). */
function toNullableInt(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') return null;
  const parsed = parseInt(trimmed, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function PlanFormModal({ isOpen, onClose, plan }: PlanFormModalProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const createMutation = useCreatePlan();
  const updateMutation = useUpdatePlan(plan?.id ?? '');

  useEffect(() => {
    if (plan) {
      setForm({
        code: plan.code,
        name: plan.name,
        description: plan.description ?? '',
        price_amount: String(plan.price_amount),
        price_currency: plan.price_currency,
        billing_interval: plan.billing_interval,
        max_active_listings: plan.max_active_listings != null ? String(plan.max_active_listings) : '',
        max_branches: plan.max_branches != null ? String(plan.max_branches) : '',
        max_staff: plan.max_staff != null ? String(plan.max_staff) : '',
        is_active: plan.is_active,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [plan, isOpen]);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (plan) {
      updateMutation.mutate(
        {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          price_amount: Number(form.price_amount) || 0,
          price_currency: form.price_currency,
          billing_interval: form.billing_interval,
          max_active_listings: toNullableInt(form.max_active_listings),
          max_branches: toNullableInt(form.max_branches),
          max_staff: toNullableInt(form.max_staff),
          is_active: form.is_active,
        },
        { onSuccess: onClose },
      );
    } else {
      createMutation.mutate(
        {
          code: form.code.trim(),
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          price_amount: Number(form.price_amount) || 0,
          price_currency: form.price_currency,
          billing_interval: form.billing_interval,
          max_active_listings: toNullableInt(form.max_active_listings),
          max_branches: toNullableInt(form.max_branches),
          max_staff: toNullableInt(form.max_staff),
          is_active: form.is_active,
        },
        { onSuccess: onClose },
      );
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={plan ? 'Edit Subscription Tier' : 'Create Subscription Tier'}
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="Code *"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            placeholder="e.g. PRO"
            disabled={!!plan}
            required
          />
          <Input
            label="Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Pro"
            required
          />
        </div>

        <Textarea
          label="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="For established dealers with multiple branches."
          rows={2}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Input
            label="Price *"
            type="number"
            min={0}
            step="0.01"
            value={form.price_amount}
            onChange={(e) => setForm({ ...form, price_amount: e.target.value })}
            required
          />
          <Select
            label="Currency"
            value={form.price_currency}
            onChange={(e) => setForm({ ...form, price_currency: e.target.value })}
            options={[
              { value: 'USD', label: 'USD' },
              { value: 'IQD', label: 'IQD' },
            ]}
          />
          <Select
            label="Billing Interval"
            value={form.billing_interval}
            onChange={(e) =>
              setForm({ ...form, billing_interval: e.target.value as 'MONTHLY' | 'YEARLY' })
            }
            options={[
              { value: 'MONTHLY', label: 'Monthly' },
              { value: 'YEARLY', label: 'Yearly' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Input
            label="Max Active Listings"
            type="number"
            min={0}
            value={form.max_active_listings}
            onChange={(e) => setForm({ ...form, max_active_listings: e.target.value })}
            placeholder="Empty = unlimited"
          />
          <Input
            label="Max Branches"
            type="number"
            min={0}
            value={form.max_branches}
            onChange={(e) => setForm({ ...form, max_branches: e.target.value })}
            placeholder="Empty = unlimited"
          />
          <Input
            label="Max Staff"
            type="number"
            min={0}
            value={form.max_staff}
            onChange={(e) => setForm({ ...form, max_staff: e.target.value })}
            placeholder="Empty = unlimited"
          />
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            className="h-4 w-4 rounded border-input"
          />
          Active (visible to dealers)
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" loading={isSaving}>
            {plan ? 'Save Changes' : 'Create Tier'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
