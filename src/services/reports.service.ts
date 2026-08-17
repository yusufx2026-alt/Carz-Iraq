import { supabase } from '@/lib/supabase';
import type { ReportInput } from '@/schemas/report.schema';
import type { Report } from '@/types/engagement';
import { toAppError } from '@/utils/errors';

/**
 * Submission-side counterpart to the Admin Reports & Moderation system
 * (Super Admin Prompt 20): the reporting *screens* (a "Report" action on
 * vehicle/dealer/showroom/message screens) aren't built yet -- several of
 * them depend on customer-facing screens (dealer/showroom detail, chat)
 * that don't exist yet either, see docs/ARCHITECTURE.md -- but the
 * database-backed submission call itself is real and complete, finishing
 * the thread schemas/report.schema.ts already started. reporterId is taken
 * explicitly rather than looked up internally, the same convention
 * requestAppointment() (appointments.service.ts) already uses: the caller
 * already has it from their own session.
 */
export async function createReport(reporterId: string, input: ReportInput): Promise<Report> {
  const { data, error } = await supabase
    .from('reports')
    .insert({
      reporter_id: reporterId,
      target_type: input.targetType,
      target_id: input.targetId,
      reason: input.reason,
      details: input.details || null,
    })
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}
