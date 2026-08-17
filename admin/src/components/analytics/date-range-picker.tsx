import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';

import {
  addDays,
  computeDateRange,
  DEFAULT_DATE_RANGE_PRESET,
  type DateRange,
  type DateRangePreset,
  fromDateInputValue,
  startOfDay,
  toDateInputValue,
} from './date-range';

const PRESETS: Exclude<DateRangePreset, 'custom'>[] = [
  'today',
  'yesterday',
  'last7',
  'last30',
  'last90',
  'thisYear',
];

export interface DateRangePickerProps {
  onChange: (range: DateRange) => void;
}

export function DateRangePicker({ onChange }: DateRangePickerProps) {
  const { t } = useTranslation();
  const [preset, setPreset] = useState<DateRangePreset>(DEFAULT_DATE_RANGE_PRESET);
  const [customFrom, setCustomFrom] = useState(() => toDateInputValue(addDays(new Date(), -29)));
  const [customTo, setCustomTo] = useState(() => toDateInputValue(new Date()));

  const presetLabel: Record<Exclude<DateRangePreset, 'custom'>, string> = {
    today: t('analytics.dateRange.today'),
    yesterday: t('analytics.dateRange.yesterday'),
    last7: t('analytics.dateRange.last7Days'),
    last30: t('analytics.dateRange.last30Days'),
    last90: t('analytics.dateRange.last90Days'),
    thisYear: t('analytics.dateRange.thisYear'),
  };

  function selectPreset(next: Exclude<DateRangePreset, 'custom'>) {
    setPreset(next);
    onChange(computeDateRange(next));
  }

  function applyCustom() {
    setPreset('custom');
    const from = startOfDay(fromDateInputValue(customFrom));
    const to = addDays(startOfDay(fromDateInputValue(customTo)), 1);
    onChange({ from, to });
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label={t('analytics.dateRange.label')}
      >
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => selectPreset(p)}
            aria-pressed={preset === p}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              preset === p
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground hover:bg-accent',
            )}
          >
            {presetLabel[p]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPreset('custom')}
          aria-pressed={preset === 'custom'}
          className={cn(
            'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            preset === 'custom'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-foreground hover:bg-accent',
          )}
        >
          {t('analytics.dateRange.custom')}
        </button>
      </div>
      {preset === 'custom' && (
        <div className="flex flex-wrap items-end gap-3">
          <Input
            type="date"
            label={t('analytics.dateRange.from')}
            value={customFrom}
            max={customTo}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="w-40"
          />
          <Input
            type="date"
            label={t('analytics.dateRange.to')}
            value={customTo}
            min={customFrom}
            max={toDateInputValue(new Date())}
            onChange={(e) => setCustomTo(e.target.value)}
            className="w-40"
          />
          <Button onClick={applyCustom} size="sm">
            {t('analytics.dateRange.apply')}
          </Button>
        </div>
      )}
    </div>
  );
}
