import type { Database } from './database.types';

export type Showroom = Database['public']['Tables']['showrooms']['Row'];
export type ShowroomInsert = Database['public']['Tables']['showrooms']['Insert'];
export type ShowroomUpdate = Database['public']['Tables']['showrooms']['Update'];

export type ShowroomBranch = Database['public']['Tables']['showroom_branches']['Row'];
export type ShowroomBranchInsert = Database['public']['Tables']['showroom_branches']['Insert'];

export type ShowroomStaff = Database['public']['Tables']['showroom_staff']['Row'];
