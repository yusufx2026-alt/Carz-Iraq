import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import type { AppointmentCalendarDay } from '@/services/appointments.service';

export interface AppointmentMonthCalendarProps {
  month: Date;
  onMonthChange: (month: Date) => void;
  days: AppointmentCalendarDay[];
  isLoading: boolean;
  selectedDate: string | null;
  onDayClick: (date: string) => void;
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/**
 * A lightweight day-count grid, not a full scheduling widget -- clicking a
 * day narrows the list view to that date (§ scheduling oversight is about
 * spotting where appointments cluster and where vehicles double-book, not
 * drag-and-drop rescheduling, which stays a list-view admin action backed
 * by the real state-machine trigger).
 */
export function AppointmentMonthCalendar({
  month,
  onMonthChange,
  days,
  isLoading,
  selectedDate,
  onDayClick,
}: AppointmentMonthCalendarProps) {
  const { t, i18n } = useTranslation();
  const countByDate = new Map(days.map((day) => [day.date, day]));

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstOfMonth = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const leadingBlanks = firstOfMonth.getDay();

  const cells: (Date | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => new Date(year, monthIndex, index + 1)),
  ];
  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    new Date(2024, 0, index + 7).toLocaleDateString(i18n.language, { weekday: 'short' }),
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onMonthChange(new Date(year, monthIndex - 1, 1))}
          aria-label={t('appointments.calendar.previousMonth')}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <span className="text-sm font-semibold text-foreground">
          {month.toLocaleDateString(i18n.language, { month: 'long', year: 'numeric' })}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onMonthChange(new Date(year, monthIndex + 1, 1))}
          aria-label={t('appointments.calendar.nextMonth')}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {weekdayLabels.map((label) => (
          <div key={label}>{label}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((date, index) => {
          if (!date) return <div key={`blank-${index}`} />;
          const key = toDateKey(date);
          const info = countByDate.get(key);
          const isSelected = selectedDate === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onDayClick(key)}
              disabled={isLoading}
              aria-pressed={isSelected}
              aria-label={
                info?.total
                  ? t('appointments.calendar.dayWithCount', { count: info.total, date: key })
                  : t('appointments.calendar.dayEmpty', { date: key })
              }
              className={cn(
                'flex h-16 flex-col items-center justify-start gap-1 rounded-md border border-border p-1 text-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isSelected && 'border-primary bg-accent',
              )}
            >
              <span className="text-foreground">{date.getDate()}</span>
              {info && info.total > 0 && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                    info.hasConflict
                      ? 'bg-destructive text-destructive-foreground'
                      : 'bg-secondary text-secondary-foreground',
                  )}
                >
                  {info.total}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
