import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { usePlans } from '@/features/billing/usePlans';
import { queryKeys } from '@/lib/queryKeys';
import { assignSubscriptionPlan } from '@/services/billing.service';
import { toast } from '@/stores/toastStore';

interface ChangePlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  showroomId: string | null;
  currentPlanId?: string;
}

export function ChangePlanModal({ isOpen, onClose, showroomId, currentPlanId }: ChangePlanModalProps) {
  const [planId, setPlanId] = useState(currentPlanId ?? '');
  const queryClient = useQueryClient();
  const { data } = usePlans({ search: '', status: 'active', sort: 'price_asc', page: 0, pageSize: 100 });
  const plans = data?.rows ?? [];

  const mutation = useMutation({
    mutationFn: () => assignSubscriptionPlan(showroomId as string, planId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.subscriptions.all() });
      toast.success('Plan assigned successfully.');
      onClose();
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to assign plan.'),
  });

  return (
    <Dialog open={isOpen} onClose={onClose} title="Change Subscription Plan">
      <div className="flex flex-col gap-4">
        <Select
          label="New Plan"
          value={planId}
          onChange={(e) => setPlanId(e.target.value)}
          placeholder="Select a plan…"
          options={plans.map((p) => ({
            value: p.id,
            label: `${p.name} — ${p.price_amount.toLocaleString()} ${p.price_currency}/${p.billing_interval.toLowerCase()}`,
          }))}
        />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            loading={mutation.isPending}
            disabled={!planId || !showroomId}
          >
            Assign Plan
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
