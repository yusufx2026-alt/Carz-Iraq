import type { Database } from './database.types';

export type Favorite = Database['public']['Tables']['favorites']['Row'];
export type Comparison = Database['public']['Tables']['comparisons']['Row'];
export type ComparisonItem = Database['public']['Tables']['comparison_items']['Row'];
export type Review = Database['public']['Tables']['reviews']['Row'];
export type Report = Database['public']['Tables']['reports']['Row'];
export type ReportInsert = Database['public']['Tables']['reports']['Insert'];
