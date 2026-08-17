import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { AppointmentStatusBadge } from '@/components/appointments/appointment-status-badge';
import { AppointmentTypeBadge } from '@/components/appointments/appointment-type-badge';
import { QueryBoundary } from '@/components/common/query-boundary';
import { ListingStatusBadge } from '@/components/vehicles/listing-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useAppointment } from '@/features/appointments/useAppointment';
import { useAppointmentActivity } from '@/features/appointments/useAppointmentActivity';
import { useAppointmentConflicts } from '@/features/appointments/useAppointmentConflicts';
import { useAppointmentMutations } from '@/features/appointments/useAppointmentMutations';
import { toast } from '@/stores/toastStore';
import type { AppointmentDetail } from '@/services/appointments.service';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

function OverviewSection({ detail }: { detail: AppointmentDetail }) {
  const { t } = useTranslation();
  const { appointment } = detail;
  const cancelReason =
    appointment.admin_cancel_reason ||
    appointment.dealer_cancel_reason ||
    appointment.customer_cancel_reason;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('appointments.detail.overview')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <AppointmentStatusBadge status={appointment.status} />
          <AppointmentTypeBadge type={appointment.appointment_type} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field
            label={t('appointments.detail.scheduledFor')}
            value={new Date(appointment.scheduled_for).toLocaleString()}
          />
          {appointment.original_scheduled_for !== appointment.scheduled_for && (
            <Field
              label={t('appointments.detail.originallyScheduledFor')}
              value={new Date(appointment.original_scheduled_for).toLocaleString()}
            />
          )}
          <Field
            label={t('appointments.detail.requestedAt')}
            value={new Date(appointment.requested_at).toLocaleString()}
          />
          {appointment.confirmed_at && (
            <Field
              label={t('appointments.detail.confirmedAt')}
              value={new Date(appointment.confirmed_at).toLocaleString()}
            />
          )}
          {appointment.cancelled_at && (
            <Field
              label={t('appointments.detail.cancelledAt')}
              value={new Date(appointment.cancelled_at).toLocaleString()}
            />
          )}
        </div>
        {cancelReason && (
          <Field label={t('appointments.detail.cancelReason')} value={cancelReason} />
        )}
        {appointment.notes && (
          <Field label={t('appointments.detail.customerNotes')} value={appointment.notes} />
        )}
        {appointment.dealer_notes && (
          <Field label={t('appointments.detail.dealerNotes')} value={appointment.dealer_notes} />
        )}
      </CardContent>
    </Card>
  );
}

function ConflictSection({ detail }: { detail: AppointmentDetail }) {
  const { t } = useTranslation();
  const conflictsQuery = useAppointmentConflicts(detail.appointment);
  const conflicts = conflictsQuery.data ?? [];
  if (conflictsQuery.isPending || conflicts.length === 0) return null;

  return (
    <Card className="border-destructive">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-semibold text-destructive">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          {t('appointments.detail.conflictTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-3 text-sm text-muted-foreground">
          {t('appointments.detail.conflictDescription')}
        </p>
        <ul className="flex flex-col divide-y divide-border">
          {conflicts.map((conflict) => (
            <li key={conflict.id} className="flex items-center justify-between gap-4 py-2 text-sm">
              <span className="text-foreground">{conflict.customerName || '—'}</span>
              <AppointmentStatusBadge status={conflict.status} />
              <Link to={`/appointments/${conflict.id}`}>
                <Button variant="outline" size="sm">
                  {t('appointments.actions.view')}
                </Button>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function PartiesSection({ detail }: { detail: AppointmentDetail }) {
  const { t } = useTranslation();
  const { customer, showroom, dealer, branch, car } = detail;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-foreground">
            {t('appointments.detail.customer')}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <div className="grid grid-cols-1 gap-1">
            <Field
              label={t('appointments.detail.name')}
              value={customer?.full_name || t('appointments.detail.notProvided')}
            />
            <Field
              label={t('appointments.detail.contact')}
              value={customer?.email || customer?.phone || t('appointments.detail.notProvided')}
            />
          </div>
          {customer && (
            <Link to={`/users/${customer.id}`}>
              <Button variant="outline" size="sm">
                {t('appointments.actions.viewCustomer')}
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-foreground">
            {t('appointments.detail.showroom')}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <div className="grid grid-cols-1 gap-1">
            <Field
              label={t('appointments.detail.showroomName')}
              value={showroom?.name || t('appointments.detail.notProvided')}
            />
            <Field
              label={t('appointments.detail.dealerName')}
              value={dealer?.business_name || t('appointments.detail.notProvided')}
            />
            {branch && <Field label={t('appointments.detail.branch')} value={branch.name} />}
          </div>
          {dealer && (
            <Link to={`/dealers/${dealer.id}`}>
              <Button variant="outline" size="sm">
                {t('appointments.actions.viewDealer')}
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>

      {car && (
        <Card className="sm:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-foreground">
              {t('appointments.detail.vehicle')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label={t('appointments.detail.vehicleTitle')} value={car.title} />
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">
                  {t('appointments.detail.vehicleStatus')}
                </span>
                <ListingStatusBadge status={car.status} />
              </div>
            </div>
            <Link to={`/vehicles/${car.id}`}>
              <Button variant="outline" size="sm">
                {t('appointments.actions.viewVehicle')}
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function AdminActionsSection({ detail }: { detail: AppointmentDetail }) {
  const { t } = useTranslation();
  const { confirm, decline, complete, markNoShow, cancel, reschedule } = useAppointmentMutations();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [newScheduledFor, setNewScheduledFor] = useState('');
  const { status, id } = detail.appointment;

  const isMutating =
    confirm.isPending ||
    decline.isPending ||
    complete.isPending ||
    markNoShow.isPending ||
    cancel.isPending ||
    reschedule.isPending;

  const isTerminal =
    status === 'CANCELLED' ||
    status === 'DECLINED' ||
    status === 'COMPLETED' ||
    status === 'NO_SHOW';
  const canMarkNoShow =
    status === 'CONFIRMED' && new Date(detail.appointment.scheduled_for) <= new Date();

  function closeDialogs() {
    setCancelOpen(false);
    setRescheduleOpen(false);
    setReason('');
    setNewScheduledFor('');
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('appointments.detail.adminActions')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {status === 'PENDING' && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() =>
              confirm.mutate(id, {
                onSuccess: () => toast.success(t('appointments.confirmSuccess')),
                onError: () => toast.error(t('appointments.mutationError')),
              })
            }
          >
            {t('appointments.actions.confirm')}
          </Button>
        )}
        {status === 'PENDING' && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() =>
              decline.mutate(id, {
                onSuccess: () => toast.success(t('appointments.declineSuccess')),
                onError: () => toast.error(t('appointments.mutationError')),
              })
            }
          >
            {t('appointments.actions.decline')}
          </Button>
        )}
        {(status === 'CONFIRMED' || status === 'RESCHEDULED') && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() =>
              complete.mutate(id, {
                onSuccess: () => toast.success(t('appointments.completeSuccess')),
                onError: () => toast.error(t('appointments.mutationError')),
              })
            }
          >
            {t('appointments.actions.complete')}
          </Button>
        )}
        {canMarkNoShow && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() =>
              markNoShow.mutate(id, {
                onSuccess: () => toast.success(t('appointments.noShowSuccess')),
                onError: () => toast.error(t('appointments.mutationError')),
              })
            }
          >
            {t('appointments.actions.markNoShow')}
          </Button>
        )}
        {!isTerminal && (
          <Button
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={() => setRescheduleOpen(true)}
          >
            {t('appointments.actions.reschedule')}
          </Button>
        )}
        {!isTerminal && (
          <Button
            variant="destructive"
            size="sm"
            disabled={isMutating}
            onClick={() => setCancelOpen(true)}
          >
            {t('appointments.actions.cancel')}
          </Button>
        )}
        {isTerminal && (
          <p className="text-sm text-muted-foreground">
            {t('appointments.detail.noActionsAvailable')}
          </p>
        )}

        <ConfirmDialog
          open={cancelOpen}
          onClose={closeDialogs}
          onConfirm={() =>
            cancel.mutate(
              { appointmentId: id, reason },
              {
                onSuccess: () => {
                  toast.success(t('appointments.cancelSuccess'));
                  closeDialogs();
                },
                onError: () => toast.error(t('appointments.mutationError')),
              },
            )
          }
          title={t('appointments.cancel.title')}
          description={t('appointments.cancel.description')}
          confirmLabel={t('appointments.cancel.confirm')}
          variant="destructive"
          loading={cancel.isPending}
          reason={{
            value: reason,
            onChange: setReason,
            label: t('appointments.cancel.reasonLabel'),
            required: true,
          }}
        />

        <Dialog
          open={rescheduleOpen}
          onClose={closeDialogs}
          title={t('appointments.reschedule.title')}
          description={t('appointments.reschedule.description')}
        >
          <div className="flex flex-col gap-4">
            <Input
              type="datetime-local"
              label={t('appointments.reschedule.newTimeLabel')}
              value={newScheduledFor}
              onChange={(event) => setNewScheduledFor(event.target.value)}
              required
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={closeDialogs} disabled={reschedule.isPending}>
                {t('common.cancel')}
              </Button>
              <Button
                disabled={!newScheduledFor}
                loading={reschedule.isPending}
                onClick={() =>
                  reschedule.mutate(
                    { appointmentId: id, scheduledFor: new Date(newScheduledFor).toISOString() },
                    {
                      onSuccess: () => {
                        toast.success(t('appointments.rescheduleSuccess'));
                        closeDialogs();
                      },
                      onError: () => toast.error(t('appointments.mutationError')),
                    },
                  )
                }
              >
                {t('appointments.reschedule.confirm')}
              </Button>
            </div>
          </div>
        </Dialog>
      </CardContent>
    </Card>
  );
}

function ActivitySection({ appointmentId }: { appointmentId: string }) {
  const { t } = useTranslation();
  const activityQuery = useAppointmentActivity(appointmentId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('appointments.detail.history')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QueryBoundary
          query={activityQuery}
          loadingMessage={t('common.loading')}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle={t('appointments.detail.noHistory')}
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

export function AppointmentDetailsPage() {
  const { t } = useTranslation();
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const appointmentQuery = useAppointment(appointmentId);

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/appointments"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('appointments.detail.backToAppointments')}
      </Link>

      <QueryBoundary query={appointmentQuery} loadingMessage={t('common.loading')}>
        {(detail) => (
          <>
            <h1 className="text-lg font-semibold text-foreground">
              {t(`appointmentTypes.${detail.appointment.appointment_type}`)}
            </h1>

            <OverviewSection detail={detail} />
            <ConflictSection detail={detail} />
            <PartiesSection detail={detail} />
            <AdminActionsSection detail={detail} />
            <ActivitySection appointmentId={detail.appointment.id} />
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
