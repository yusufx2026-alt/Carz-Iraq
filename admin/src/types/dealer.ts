import type { Database } from './database.types';

export type Dealer = Database['public']['Tables']['dealers']['Row'];
export type Showroom = Database['public']['Tables']['showrooms']['Row'];
export type ShowroomBranch = Database['public']['Tables']['showroom_branches']['Row'];
export type ShowroomStaff = Database['public']['Tables']['showroom_staff']['Row'];
