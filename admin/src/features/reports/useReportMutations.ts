import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  addReportNote,
  assignReport,
  escalateReport,
  rejectReport,
  reopenReport,
  resolveReport,
  startReportInvestigation,
  startReportReview,
} from '@/services/reports.service';

/**
 * Grouped rather than one hook per action, same call as
 * useDealerVerificationMutations/useVehicleModerationMutations -- every
 * action here shares the same invalidation and is used together on the
 * report detail page, each still its own real useMutation().
 */
export function useReportMutations() {
  const queryClient = useQueryClient();

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all() });

  const assign = useMutation({
    mutationFn: ({ reportId, adminId }: { reportId: string; adminId: string | null }) =>
      assignReport(reportId, adminId),
    onSuccess: invalidate,
  });
  const startReview = useMutation({ mutationFn: startReportReview, onSuccess: invalidate });
  const startInvestigation = useMutation({
    mutationFn: startReportInvestigation,
    onSuccess: invalidate,
  });
  const resolve = useMutation({
    mutationFn: ({ reportId, notes }: { reportId: string; notes: string }) =>
      resolveReport(reportId, notes),
    onSuccess: invalidate,
  });
  const reject = useMutation({
    mutationFn: ({ reportId, notes }: { reportId: string; notes: string }) =>
      rejectReport(reportId, notes),
    onSuccess: invalidate,
  });
  const escalate = useMutation({
    mutationFn: ({ reportId, notes }: { reportId: string; notes: string }) =>
      escalateReport(reportId, notes),
    onSuccess: invalidate,
  });
  const reopen = useMutation({ mutationFn: reopenReport, onSuccess: invalidate });
  const addNote = useMutation({
    mutationFn: ({ reportId, note }: { reportId: string; note: string }) =>
      addReportNote(reportId, note),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports.notes(variables.reportId) });
      invalidate();
    },
  });

  return { assign, startReview, startInvestigation, resolve, reject, escalate, reopen, addNote };
}
