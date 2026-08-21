import { create } from 'zustand';

interface DealerContextState {
  /** In-memory only (not persisted) -- resets to "first available" on cold start rather than risk pointing at a showroom the signed-in profile no longer belongs to. */
  selectedShowroomId: string | null;
  setSelectedShowroomId: (showroomId: string) => void;
}

/**
 * Which of the signed-in dealer/staff's showrooms is "active" for every
 * dealer-side screen that scopes itself to one showroom (Dashboard, Vehicle
 * create, Analytics, ...). Only meaningfully used when useMyShowroomIds()
 * resolves more than one id -- the common single-showroom case just always
 * reads the one id directly and never touches this store.
 */
export const useDealerContextStore = create<DealerContextState>((set) => ({
  selectedShowroomId: null,
  setSelectedShowroomId: (showroomId) => set({ selectedShowroomId: showroomId }),
}));
