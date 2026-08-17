export interface DateRange {
  from: Date;
  to: Date;
}

export type DateRangePreset =
  'today' | 'yesterday' | 'last7' | 'last30' | 'last90' | 'thisYear' | 'custom';

export function startOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** date_from/date_to are always [from, to) -- every preset's `to` reflects that. */
export function computeDateRange(preset: Exclude<DateRangePreset, 'custom'>): DateRange {
  const now = new Date();
  switch (preset) {
    case 'today':
      return { from: startOfDay(now), to: now };
    case 'yesterday':
      return { from: startOfDay(addDays(now, -1)), to: startOfDay(now) };
    case 'last7':
      return { from: startOfDay(addDays(now, -6)), to: now };
    case 'last30':
      return { from: startOfDay(addDays(now, -29)), to: now };
    case 'last90':
      return { from: startOfDay(addDays(now, -89)), to: now };
    case 'thisYear':
      return { from: new Date(now.getFullYear(), 0, 1), to: now };
  }
}

export const DEFAULT_DATE_RANGE_PRESET: Exclude<DateRangePreset, 'custom'> = 'last30';

// yyyy-MM-dd built from local date parts, not toISOString() (which is UTC
// and can shift the calendar day for any non-zero timezone offset).
export function toDateInputValue(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// The 3-arg Date constructor uses local time, unlike new Date("yyyy-MM-dd")
// (always UTC) -- avoids the same footgun in the other direction.
export function fromDateInputValue(value: string): Date {
  const parts = value.split('-').map(Number);
  return new Date(parts[0] ?? 1970, (parts[1] ?? 1) - 1, parts[2] ?? 1);
}
