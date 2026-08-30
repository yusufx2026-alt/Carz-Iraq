import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { QueryBoundary } from '@/components/common/query-boundary';
import { DealerVerificationBadge } from '@/components/dealers/dealer-verification-badge';
import { ReportPriorityBadge } from '@/components/reports/report-priority-badge';
import { ReportStatusBadge } from '@/components/reports/report-status-badge';
import { ListingStatusBadge } from '@/components/vehicles/listing-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { LoadingState } from '@/components/ui/loading-state';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/users/status-badge';
import { Textarea } from '@/components/ui/textarea';
import { useAssignableAdmins } from '@/features/reports/useAssignableAdmins';
import { useReport } from '@/features/reports/useReport';
import { useReportActivity } from '@/features/reports/useReportActivity';
import { useReportedEntityPreview } from '@/features/reports/useReportedEntityPreview';
import { useReportMutations } from '@/features/reports/useReportMutations';
import { useReportNotes } from '@/features/reports/useReportNotes';
import { toast } from '@/stores/toastStore';
import type { ReportedEntityPreview, ReportDetail } from '@/services/reports.service';
import { formatReportId } from '@/utils/reportId';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

function ReportInfoSection({ detail }: { detail: ReportDetail }) {
  const { t } = useTranslation();
  const { report } = detail;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('reports.detail.overview')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <ReportStatusBadge status={report.status} />
          <ReportPriorityBadge priority={report.priority} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label={t('reports.detail.reportId')} value={formatReportId(report.id)} />
          <Field label={t('reports.detail.reason')} value={t(`reportReasons.${report.reason}`)} />
          <Field
            label={t('reports.detail.targetType')}
            value={t(`reportTargetTypes.${report.target_type}`)}
          />
          <Field
            label={t('reports.detail.createdAt')}
            value={new Date(report.created_at).toLocaleString()}
          />
          <Field
            label={t('reports.detail.updatedAt')}
            value={new Date(report.updated_at).toLocaleString()}
          />
        </div>
        {report.details && <Field label={t('reports.detail.description')} value={report.details} />}
        {report.resolution_notes && (
          <Field label={t('reports.detail.resolutionNotes')} value={report.resolution_notes} />
        )}
      </CardContent>
    </Card>
  );
}

function ReporterSection({ detail }: { detail: ReportDetail }) {
  const { t } = useTranslation();
  const { reporter } = detail;
  if (!reporter) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-foreground">
            {t('reports.detail.reporter')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{t('reports.detail.notProvided')}</p>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('reports.detail.reporter')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between">
        <div className="grid grid-cols-2 gap-4">
          <Field
            label={t('reports.detail.reporterName')}
            value={reporter.full_name || t('reports.detail.notProvided')}
          />
          <Field
            label={t('reports.detail.reporterEmail')}
            value={reporter.email || t('reports.detail.notProvided')}
          />
        </div>
        <Link to={`/users/${reporter.id}`}>
          <Button variant="outline" size="sm">
            {t('reports.detail.viewReporter')}
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

function EntityPreviewBody({ preview }: { preview: ReportedEntityPreview }) {
  const { t } = useTranslation();

  switch (preview.kind) {
    case 'VEHICLE':
      return (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {preview.coverImageUrl ? (
              <img src={preview.coverImageUrl} alt="" className="h-12 w-16 rounded object-cover" />
            ) : (
              <div className="flex h-12 w-16 items-center justify-center rounded bg-secondary text-[10px] text-muted-foreground">
                {t('vehicles.noImage')}
              </div>
            )}
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              <Field label={t('reports.detail.entity.vehicleTitle')} value={preview.car.title} />
              <Field
                label={t('reports.detail.entity.brandModel')}
                value={[preview.brandName, preview.modelName].filter(Boolean).join(' ') || '—'}
              />
              <Field label={t('reports.detail.entity.dealer')} value={preview.dealerName || '—'} />
              <Field
                label={t('reports.detail.entity.showroom')}
                value={preview.showroomName || '—'}
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">
                  {t('reports.detail.entity.status')}
                </span>
                <ListingStatusBadge status={preview.car.status} />
              </div>
            </div>
          </div>
          <Link to={`/vehicles/${preview.car.id}`}>
            <Button variant="outline" size="sm">
              {t('reports.detail.entity.viewVehicle')}
            </Button>
          </Link>
        </div>
      );
    case 'DEALER':
      return (
        <div className="flex items-center justify-between gap-4">
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <Field label={t('reports.detail.entity.dealer')} value={preview.dealer.business_name} />
            <Field label={t('reports.detail.entity.owner')} value={preview.ownerName || '—'} />
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">
                {t('reports.detail.entity.status')}
              </span>
              <DealerVerificationBadge status={preview.dealer.verification_status} />
            </div>
          </div>
          <Link to={`/dealers/${preview.dealer.id}`}>
            <Button variant="outline" size="sm">
              {t('reports.detail.entity.viewDealer')}
            </Button>
          </Link>
        </div>
      );
    case 'SHOWROOM':
      return (
        <div className="flex items-center justify-between gap-4">
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <Field label={t('reports.detail.entity.showroom')} value={preview.showroom.name} />
            <Field label={t('reports.detail.entity.dealer')} value={preview.dealerName || '—'} />
          </div>
          {preview.dealerId && (
            <Link to={`/dealers/${preview.dealerId}`}>
              <Button variant="outline" size="sm">
                {t('reports.detail.entity.viewDealer')}
              </Button>
            </Link>
          )}
        </div>
      );
    case 'USER':
      return (
        <div className="flex items-center justify-between gap-4">
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <Field
              label={t('reports.detail.entity.name')}
              value={preview.profile.full_name || '—'}
            />
            <Field label={t('reports.detail.entity.email')} value={preview.profile.email || '—'} />
            <Field
              label={t('reports.detail.entity.role')}
              value={t(`roles.${preview.profile.role}`)}
            />
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">
                {t('reports.detail.entity.status')}
              </span>
              <StatusBadge status={preview.profile.status} />
            </div>
          </div>
          <Link to={`/users/${preview.profile.id}`}>
            <Button variant="outline" size="sm">
              {t('reports.detail.entity.viewUser')}
            </Button>
          </Link>
        </div>
      );
    case 'MESSAGE': {
      const { conversation } = preview;
      return (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-muted-foreground">
            {t('reports.detail.entity.messageViewLogged')}
          </p>
          <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto rounded-md border border-border p-3">
            {conversation.messages.map((message) => {
              const isFlagged = message.id === conversation.flagged_message_id;
              return (
                <li
                  key={message.id}
                  className={`flex flex-col gap-0.5 rounded-md p-2 text-sm ${
                    isFlagged
                      ? 'border border-destructive bg-destructive/5'
                      : 'border border-transparent bg-secondary/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground">
                      {message.sender_name || t('reports.detail.entity.unknownSender')}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(message.created_at).toLocaleString()}
                    </span>
                  </div>
                  {isFlagged && (
                    <span className="text-[10px] font-medium uppercase text-destructive">
                      {t('reports.detail.entity.flaggedMessage')}
                    </span>
                  )}
                  <span className="text-foreground">
                    {message.deleted_at
                      ? t('reports.detail.entity.messageDeleted')
                      : message.body || t('reports.detail.entity.noMessageBody')}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      );
    }
    case 'APPOINTMENT':
      return (
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
          <Field label={t('reports.detail.entity.customer')} value={preview.customerName || '—'} />
          <Field label={t('reports.detail.entity.showroom')} value={preview.showroomName || '—'} />
          <Field
            label={t('reports.detail.entity.scheduledFor')}
            value={new Date(preview.appointment.scheduled_for).toLocaleString()}
          />
          <Field
            label={t('reports.detail.entity.status')}
            value={t(`appointmentStatuses.${preview.appointment.status}`)}
          />
        </div>
      );
    case 'REVIEW':
      return (
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
          <Field label={t('reports.detail.entity.author')} value={preview.authorName || '—'} />
          <Field label={t('reports.detail.entity.showroom')} value={preview.showroomName || '—'} />
          <Field label={t('reports.detail.entity.rating')} value={String(preview.review.rating)} />
          {preview.review.body && (
            <Field label={t('reports.detail.entity.reviewBody')} value={preview.review.body} />
          )}
        </div>
      );
    case 'OTHER':
      return (
        <p className="text-sm text-muted-foreground">{t('reports.detail.entity.noPreview')}</p>
      );
    case 'NOT_FOUND':
      return <p className="text-sm text-muted-foreground">{t('reports.detail.entity.notFound')}</p>;
  }
}

function EntityPreviewSection({ detail }: { detail: ReportDetail }) {
  const { t } = useTranslation();
  const previewQuery = useReportedEntityPreview(
    detail.report.target_type,
    detail.report.target_id,
    detail.report.id,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('reports.detail.reportedEntity')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QueryBoundary query={previewQuery} loadingMessage={t('common.loading')}>
          {(preview) => <EntityPreviewBody preview={preview} />}
        </QueryBoundary>
      </CardContent>
    </Card>
  );
}

function AssignmentSection({ detail }: { detail: ReportDetail }) {
  const { t } = useTranslation();
  const adminsQuery = useAssignableAdmins();
  const { assign } = useReportMutations();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('reports.detail.assignment')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="w-64">
          <Select
            label={t('reports.detail.assignTo')}
            value={detail.report.assigned_to ?? ''}
            disabled={assign.isPending}
            onChange={(event) => {
              const value = event.target.value;
              assign.mutate(
                { reportId: detail.report.id, adminId: value || null },
                {
                  onSuccess: () => toast.success(t('reports.assignSuccess')),
                  onError: () => toast.error(t('reports.mutationError')),
                },
              );
            }}
            options={[
              { value: '', label: t('reports.unassigned') },
              ...(adminsQuery.data ?? []).map((admin) => ({
                value: admin.id,
                label: admin.full_name || admin.email || admin.id,
              })),
            ]}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function StatusActionsSection({ detail }: { detail: ReportDetail }) {
  const { t } = useTranslation();
  const { startReview, startInvestigation, resolve, reject, escalate, reopen } =
    useReportMutations();
  const [resolveOpen, setResolveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const { status } = detail.report;

  const isMutating =
    startReview.isPending ||
    startInvestigation.isPending ||
    resolve.isPending ||
    reject.isPending ||
    escalate.isPending ||
    reopen.isPending;

  function closeDialogs() {
    setResolveOpen(false);
    setRejectOpen(false);
    setEscalateOpen(false);
    setNotes('');
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('reports.detail.statusActions')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {(status === 'OPEN' || status === 'REOPENED') && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() =>
              startReview.mutate(detail.report.id, {
                onSuccess: () => toast.success(t('reports.statusUpdateSuccess')),
                onError: () => toast.error(t('reports.mutationError')),
              })
            }
          >
            {t('reports.actions.startReview')}
          </Button>
        )}
        {status === 'UNDER_REVIEW' && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() =>
              startInvestigation.mutate(detail.report.id, {
                onSuccess: () => toast.success(t('reports.statusUpdateSuccess')),
                onError: () => toast.error(t('reports.mutationError')),
              })
            }
          >
            {t('reports.actions.startInvestigation')}
          </Button>
        )}
        {(status === 'INVESTIGATING' || status === 'ESCALATED') && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() => setResolveOpen(true)}
          >
            {t('reports.actions.resolve')}
          </Button>
        )}
        {(status === 'UNDER_REVIEW' || status === 'INVESTIGATING' || status === 'ESCALATED') && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() => setRejectOpen(true)}
          >
            {t('reports.actions.reject')}
          </Button>
        )}
        {status === 'INVESTIGATING' && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() => setEscalateOpen(true)}
          >
            {t('reports.actions.escalate')}
          </Button>
        )}
        {(status === 'RESOLVED' || status === 'REJECTED') && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() =>
              reopen.mutate(detail.report.id, {
                onSuccess: () => toast.success(t('reports.reopenSuccess')),
                onError: () => toast.error(t('reports.mutationError')),
              })
            }
          >
            {t('reports.actions.reopen')}
          </Button>
        )}

        <ConfirmDialog
          open={resolveOpen}
          onClose={closeDialogs}
          onConfirm={() =>
            resolve.mutate(
              { reportId: detail.report.id, notes },
              {
                onSuccess: () => {
                  toast.success(t('reports.resolveSuccess'));
                  closeDialogs();
                },
                onError: () => toast.error(t('reports.mutationError')),
              },
            )
          }
          title={t('reports.resolve.title')}
          description={t('reports.resolve.description')}
          confirmLabel={t('reports.resolve.confirm')}
          loading={resolve.isPending}
          reason={{
            value: notes,
            onChange: setNotes,
            label: t('reports.resolve.notesLabel'),
            required: true,
          }}
        />

        <ConfirmDialog
          open={rejectOpen}
          onClose={closeDialogs}
          onConfirm={() =>
            reject.mutate(
              { reportId: detail.report.id, notes },
              {
                onSuccess: () => {
                  toast.success(t('reports.rejectSuccess'));
                  closeDialogs();
                },
                onError: () => toast.error(t('reports.mutationError')),
              },
            )
          }
          title={t('reports.reject.title')}
          description={t('reports.reject.description')}
          confirmLabel={t('reports.reject.confirm')}
          variant="destructive"
          loading={reject.isPending}
          reason={{
            value: notes,
            onChange: setNotes,
            label: t('reports.reject.notesLabel'),
            required: true,
          }}
        />

        <ConfirmDialog
          open={escalateOpen}
          onClose={closeDialogs}
          onConfirm={() =>
            escalate.mutate(
              { reportId: detail.report.id, notes },
              {
                onSuccess: () => {
                  toast.success(t('reports.escalateSuccess'));
                  closeDialogs();
                },
                onError: () => toast.error(t('reports.mutationError')),
              },
            )
          }
          title={t('reports.escalate.title')}
          description={t('reports.escalate.description')}
          confirmLabel={t('reports.escalate.confirm')}
          variant="destructive"
          loading={escalate.isPending}
          reason={{
            value: notes,
            onChange: setNotes,
            label: t('reports.escalate.notesLabel'),
            required: true,
          }}
        />
      </CardContent>
    </Card>
  );
}

function NotesSection({ reportId }: { reportId: string }) {
  const { t } = useTranslation();
  const notesQuery = useReportNotes(reportId);
  const { addNote } = useReportMutations();
  const [draft, setDraft] = useState('');

  function submitNote() {
    if (!draft.trim()) return;
    addNote.mutate(
      { reportId, note: draft },
      {
        onSuccess: () => setDraft(''),
        onError: () => toast.error(t('reports.mutationError')),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('reports.detail.internalNotes')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Textarea
            placeholder={t('reports.detail.addNotePlaceholder')}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button
            variant="outline"
            size="sm"
            className="self-end"
            disabled={!draft.trim() || addNote.isPending}
            loading={addNote.isPending}
            onClick={submitNote}
          >
            {t('reports.detail.addNote')}
          </Button>
        </div>
        {notesQuery.isPending ? (
          <LoadingState />
        ) : notesQuery.data && notesQuery.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('reports.detail.noNotes')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {(notesQuery.data ?? []).map((note) => (
              <li key={note.id} className="flex flex-col gap-1 py-3 text-sm">
                <span className="text-foreground">{note.note}</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(note.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ActivitySection({ reportId }: { reportId: string }) {
  const { t } = useTranslation();
  const activityQuery = useReportActivity(reportId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('reports.detail.reportHistory')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QueryBoundary
          query={activityQuery}
          loadingMessage={t('common.loading')}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle={t('reports.detail.noHistory')}
        >
          {(entries) => (
            <ul className="flex flex-col divide-y divide-border">
              {entries.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                  <span className="text-foreground">{entry.action}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(entry.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </QueryBoundary>
      </CardContent>
    </Card>
  );
}

export function ReportDetailsPage() {
  const { t } = useTranslation();
  const { reportId } = useParams<{ reportId: string }>();
  const reportQuery = useReport(reportId);

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/reports"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('reports.detail.backToReports')}
      </Link>

      <QueryBoundary query={reportQuery} loadingMessage={t('common.loading')}>
        {(detail) => (
          <>
            <h1 className="text-lg font-semibold text-foreground">
              {formatReportId(detail.report.id)}
            </h1>

            <ReportInfoSection detail={detail} />
            <ReporterSection detail={detail} />
            <EntityPreviewSection detail={detail} />
            <AssignmentSection detail={detail} />
            <StatusActionsSection detail={detail} />
            <NotesSection reportId={detail.report.id} />
            <ActivitySection reportId={detail.report.id} />
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
