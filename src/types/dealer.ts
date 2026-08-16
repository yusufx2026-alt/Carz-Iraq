import type { Database } from './database.types';

export type Dealer = Database['public']['Tables']['dealers']['Row'];
export type DealerInsert = Database['public']['Tables']['dealers']['Insert'];
export type DealerUpdate = Database['public']['Tables']['dealers']['Update'];
