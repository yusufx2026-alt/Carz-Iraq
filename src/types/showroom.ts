import type { Database } from './database.types';

export type Showroom = Database['public']['Tables']['showrooms']['Row'];
export type ShowroomInsert = Database['public']['Tables']['showrooms']['Insert'];
export type ShowroomUpdate = Database['public']['Tables']['showrooms']['Update'];

export type ShowroomBranch = Database['public']['Tables']['showroom_branches']['Row'];
export type ShowroomBranchInsert = Database['public']['Tables']['showroom_branches']['Insert'];
export type ShowroomBranchUpdate = Database['public']['Tables']['showroom_branches']['Update'];

export type ShowroomStaff = Database['public']['Tables']['showroom_staff']['Row'];
export type ShowroomStaffInsert = Database['public']['Tables']['showroom_staff']['Insert'];
export type ShowroomStaffUpdate = Database['public']['Tables']['showroom_staff']['Update'];

/** showroom_branches.working_hours' real shape -- stored as jsonb (Json in the generated Row type), see docs/DATABASE.md §4.2. */
export interface DayHours {
  open: string;
  close: string;
}
export const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
export type WeekdayKey = (typeof WEEKDAY_KEYS)[number];
export type WorkingHours = Partial<Record<WeekdayKey, DayHours | null>>;
