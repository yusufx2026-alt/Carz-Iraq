import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { queryKeys } from '@/lib/queryKeys';
import { recordPayment } from '@/services/billing.service';
import type { PaymentMethodEnum } from '@/types/database.types';
import { toast } from '@/stores/toastStore';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  showroomId: string | null;
  subscriptionId: string | null;
  defaultAmount?: number;
  defaultCurrency?: string;
}

const PAYMENT_METHODS: { value: PaymentMethodEnum; label: string }[] = [
  { value: 'ZAIN_CASH', label: 'ZainCash' },
  { value: 'QI_CARD', label: 'Qi Card' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'CREDIT_CARD', label: 'Credit Card' },
  { value: 'DEBIT_CARD', label: 'Debit Card' },
  { value: 'OTHER', label: 'Other' },
];

export function RecordPaymentModal({
  isOpen,
  onClose,
  showroomId,
  subscriptionId,
  defaultAmount,
  defaultCurrency,
}: RecordPaymentModalProps) {
  const [amount, setAmount] = useState(String(defaultAmount ?? ''));
  const [currency, setCurrency] = useState(defaultCurrency ?? 'USD');
  const [method, setMethod] = useState<PaymentMethodEnum>('ZAIN_CASH');
  const [reference, setReference] = useState('');
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      recordPayment({
        showroomId: showroomId as string,
        subscriptionId,
        amount: Number(amount) || 0,
        currency,
        method,
        externalReference: reference.trim() || undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.payments.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.invoices.all() });
      toast.success('Payment recorded successfully.');
      onClose();
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to record payment.'),
  });

  return (
    <Dialog open={isOpen} onClose={onClose} title="Record Payment Received">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Amount *"
            type="number"
            min={0}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <Select
            label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            options={[
              { value: 'USD', label: 'USD' },
              { value: 'IQD', label: 'IQD' },
            ]}
          />
        </div>
        <Select
          label="Payment Method"
          value={method}
          onChange={(e) => setMethod(e.target.value as PaymentMethodEnum)}
          options={PAYMENT_METHODS}
        />
        <Input
          label="Reference (optional)"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="Transaction ID / receipt number"
        />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            loading={mutation.isPending}
            disabled={!amount || !showroomId}
          >
            Record Payment
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
