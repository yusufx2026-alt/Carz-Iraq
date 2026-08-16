import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { QueryBoundary } from '@/components/common/query-boundary';
import { DealerVerificationBadge } from '@/components/dealers/dealer-verification-badge';
import { ShowroomStatusBadge } from '@/components/dealers/showroom-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { LoadingState } from '@/components/ui/loading-state';
import { StatusBadge } from '@/components/users/status-badge';
import { useDealer } from '@/features/dealers/useDealer';
import { useDealerActivity } from '@/features/dealers/useDealerActivity';
import { useDealerAppointmentCounts } from '@/features/dealers/useDealerAppointmentCounts';
import { useDealerShowrooms } from '@/features/dealers/useDealerShowrooms';
import { useDealerVehicleCounts } from '@/features/dealers/useDealerVehicleCounts';
import { useDealerVerificationMutations } from '@/features/dealers/useDealerVerificationMutations';
import { useSetBranchActive } from '@/features/dealers/useSetBranchActive';
import { useShowroomBranches } from '@/features/dealers/useShowroomBranches';
import { useShowroomStaff } from '@/features/dealers/useShowroomStaff';
import { useShowroomStatusMutations } from '@/features/dealers/useShowroomStatusMutations';
import { useReactivateUser } from '@/features/users/useReactivateUser';
import { useSuspendUser } from '@/features/users/useSuspendUser';
import { toast } from '@/stores/toastStore';
import type { AppointmentStatusEnum, ListingStatusEnum } from '@/types/database.types';
import type { Showroom } from '@/types/dealer';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

function OverviewSection({
  dealer,
  owner,
  onApprove,
  onReject,
  onSuspend,
  onReactivate,
  isMutating,
}: {
  dealer: NonNullable<ReturnType<typeof useDealer>['data']>['dealer'];
  owner: NonNullable<ReturnType<typeof useDealer>['data']>['owner'];
  onApprove: () => void;
  onReject: () => void;
  onSuspend: () => void;
  onReactivate: () => void;
  isMutating: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('dealers.detail.overview')}
        </CardTitle>
        <div className="flex gap-2">
          {(dealer.verification_status === 'PENDING' ||
            dealer.verification_status === 'REJECTED') && (
            <Button variant="outline" size="sm" onClick={onApprove} disabled={isMutating}>
              {t('dealers.actions.approve')}
            </Button>
          )}
          {dealer.verification_status === 'PENDING' && (
            <Button variant="outline" size="sm" onClick={onReject} disabled={isMutating}>
              {t('dealers.actions.reject')}
            </Button>
          )}
          {dealer.verification_status === 'APPROVED' && (
            <Button variant="outline" size="sm" onClick={onSuspend} disabled={isMutating}>
              {t('dealers.actions.suspend')}
            </Button>
          )}
          {dealer.verification_status === 'SUSPENDED' && (
            <Button variant="outline" size="sm" onClick={onReactivate} disabled={isMutating}>
              {t('dealers.actions.reactivate')}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <DealerVerificationBadge status={dealer.verification_status} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label={t('dealers.detail.businessName')} value={dealer.business_name} />
          <Field
            label={t('dealers.detail.registrationNumber')}
            value={dealer.business_registration_number || t('dealers.detail.notProvided')}
          />
          <Field
            label={t('dealers.detail.taxNumber')}
            value={dealer.tax_number || t('dealers.detail.notProvided')}
          />
          <Field
            label={t('dealers.detail.ownerName')}
            value={owner?.full_name || t('dealers.detail.notProvided')}
          />
          <Field
            label={t('dealers.detail.ownerEmail')}
            value={owner?.email || t('dealers.detail.notProvided')}
          />
          <Field
            label={t('dealers.detail.ownerPhone')}
            value={owner?.phone || t('dealers.detail.notProvided')}
          />
          <Field
            label={t('dealers.detail.createdAt')}
            value={new Date(dealer.created_at).toLocaleString()}
          />
        </div>
        {dealer.verification_notes && (
          <Field label={t('dealers.detail.verificationNotes')} value={dealer.verification_notes} />
        )}
      </CardContent>
    </Card>
  );
}

function ShowroomsSection({ showrooms }: { showrooms: Showroom[] }) {
  const { t } = useTranslation();
  const { approve, reject, suspend } = useShowroomStatusMutations();

  function runAction(action: 'approve' | 'reject' | 'suspend', showroomId: string) {
    const mutation = action === 'approve' ? approve : action === 'reject' ? reject : suspend;
    mutation.mutate(showroomId, {
      onSuccess: () => toast.success(t('dealers.detail.showroomActionSuccess')),
      onError: () => toast.error(t('dealers.mutationError')),
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('dealers.detail.showrooms')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {showrooms.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('dealers.detail.noShowrooms')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {showrooms.map((showroom) => (
              <li key={showroom.id} className="flex items-center justify-between gap-4 py-3">
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-medium text-foreground">{showroom.name}</span>
                  <ShowroomStatusBadge status={showroom.status} />
                </div>
                <div className="flex gap-2">
                  {showroom.status === 'PENDING_REVIEW' && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => runAction('approve', showroom.id)}
                      >
                        {t('dealers.detail.showroomApprove')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => runAction('reject', showroom.id)}
                      >
                        {t('dealers.detail.showroomReject')}
                      </Button>
                    </>
                  )}
                  {showroom.status === 'APPROVED' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => runAction('suspend', showroom.id)}
                    >
                      {t('dealers.detail.showroomSuspend')}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function BranchesSection({ showroomIds }: { showroomIds: string[] }) {
  const { t } = useTranslation();
  const branchesQuery = useShowroomBranches(showroomIds);
  const setBranchActive = useSetBranchActive();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('dealers.detail.branches')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QueryBoundary
          query={branchesQuery}
          loadingMessage={t('common.loading')}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle={t('dealers.detail.noBranches')}
        >
          {(branches) => (
            <ul className="flex flex-col divide-y divide-border">
              {branches.map((branch) => (
                <li
                  key={branch.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-foreground">{branch.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {branch.governorate} — {branch.address_line}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    loading={setBranchActive.isPending}
                    onClick={() =>
                      setBranchActive.mutate({ branchId: branch.id, isActive: !branch.is_active })
                    }
                  >
                    {branch.is_active
                      ? t('dealers.detail.deactivateBranch')
                      : t('dealers.detail.activateBranch')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </QueryBoundary>
      </CardContent>
    </Card>
  );
}

function StaffSection({ showroomIds }: { showroomIds: string[] }) {
  const { t } = useTranslation();
  const staffQuery = useShowroomStaff(showroomIds);
  const suspendUser = useSuspendUser();
  const reactivateUser = useReactivateUser();
  const [reason, setReason] = useState('');
  const [suspendTargetId, setSuspendTargetId] = useState<string | null>(null);

  function handleReactivate(profileId: string) {
    reactivateUser.mutate(profileId, {
      onSuccess: () => toast.success(t('users.reactivateSuccess')),
      onError: () => toast.error(t('users.mutationError')),
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('dealers.detail.staff')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QueryBoundary
          query={staffQuery}
          loadingMessage={t('common.loading')}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle={t('dealers.detail.noStaff')}
        >
          {(staffRows) => (
            <>
              <ul className="flex flex-col divide-y divide-border">
                {staffRows.map((staff) => (
                  <li
                    key={staff.id}
                    className="flex items-center justify-between gap-4 py-3 text-sm"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-foreground">
                        {staff.profile?.full_name || staff.profile?.email || staff.profile_id}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t(`staffRoles.${staff.staff_role}`)} — {t(`staffStatuses.${staff.status}`)}
                      </span>
                    </div>
                    {staff.profile && <StatusBadge status={staff.profile.status} />}
                    <div className="flex gap-2">
                      {staff.profile?.status === 'SUSPENDED' ? (
                        <Button
                          variant="outline"
                          size="sm"
                          loading={reactivateUser.isPending}
                          onClick={() => handleReactivate(staff.profile_id)}
                        >
                          {t('users.actions.reactivate')}
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSuspendTargetId(staff.profile_id)}
                        >
                          {t('users.actions.suspend')}
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <ConfirmDialog
                open={!!suspendTargetId}
                onClose={() => {
                  setSuspendTargetId(null);
                  setReason('');
                }}
                onConfirm={() => {
                  if (!suspendTargetId) return;
                  suspendUser.mutate(
                    { userId: suspendTargetId, reason },
                    {
                      onSuccess: () => {
                        toast.success(t('users.suspendSuccess'));
                        setSuspendTargetId(null);
                        setReason('');
                      },
                      onError: () => toast.error(t('users.mutationError')),
                    },
                  );
                }}
                title={t('users.suspend.title', { name: '' })}
                description={t('users.suspend.description')}
                confirmLabel={t('users.suspend.confirm')}
                variant="destructive"
                loading={suspendUser.isPending}
                reason={{
                  value: reason,
                  onChange: setReason,
                  label: t('users.suspend.reasonLabel'),
                  required: true,
                }}
              />
            </>
          )}
        </QueryBoundary>
      </CardContent>
    </Card>
  );
}

function VehiclesAndAppointmentsSection({ showroomIds }: { showroomIds: string[] }) {
  const { t } = useTranslation();
  const vehiclesQuery = useDealerVehicleCounts(showroomIds);
  const appointmentsQuery = useDealerAppointmentCounts(showroomIds);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-foreground">
            {t('dealers.detail.vehicles')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {vehiclesQuery.isPending ? (
            <LoadingState />
          ) : (
            <div className="flex flex-col gap-2">
              <Field
                label={t('dealers.detail.vehiclesTotal')}
                value={String(vehiclesQuery.data?.total ?? 0)}
              />
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                {Object.entries(vehiclesQuery.data?.byStatus ?? {}).map(([status, count]) => (
                  <span key={status} className="text-muted-foreground">
                    {t(`listingStatuses.${status as ListingStatusEnum}`)}:{' '}
                    <span className="text-foreground">{count}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-foreground">
            {t('dealers.detail.appointments')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {appointmentsQuery.isPending ? (
            <LoadingState />
          ) : (
            <div className="flex flex-col gap-2">
              <Field
                label={t('dealers.detail.appointmentsTotal')}
                value={String(appointmentsQuery.data?.total ?? 0)}
              />
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                {Object.entries(appointmentsQuery.data?.byStatus ?? {}).map(([status, count]) => (
                  <span key={status} className="text-muted-foreground">
                    {t(`appointmentStatuses.${status as AppointmentStatusEnum}`)}:{' '}
                    <span className="text-foreground">{count}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ActivitySection({ dealerId, showroomIds }: { dealerId: string; showroomIds: string[] }) {
  const { t } = useTranslation();
  const activityQuery = useDealerActivity(dealerId, showroomIds);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('dealers.detail.recentActivity')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QueryBoundary
          query={activityQuery}
          loadingMessage={t('common.loading')}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle={t('dealers.detail.noActivity')}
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

export function DealerDetailsPage() {
  const { t } = useTranslation();
  const { dealerId } = useParams<{ dealerId: string }>();
  const dealerQuery = useDealer(dealerId);
  const showroomsQuery = useDealerShowrooms(dealerId);
  const { approve, reject, suspend, reactivate } = useDealerVerificationMutations();

  const [rejectOpen, setRejectOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [reactivateOpen, setReactivateOpen] = useState(false);
  const [reason, setReason] = useState('');

  const showroomIds = showroomsQuery.data?.map((showroom) => showroom.id);
  const isMutating =
    approve.isPending || reject.isPending || suspend.isPending || reactivate.isPending;

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/dealers"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('dealers.detail.backToDealers')}
      </Link>

      <QueryBoundary query={dealerQuery} loadingMessage={t('common.loading')}>
        {({ dealer, owner }) => (
          <>
            <h1 className="text-lg font-semibold text-foreground">{dealer.business_name}</h1>

            <OverviewSection
              dealer={dealer}
              owner={owner}
              isMutating={isMutating}
              onApprove={() =>
                approve.mutate(dealer.id, {
                  onSuccess: () => toast.success(t('dealers.approveSuccess')),
                  onError: () => toast.error(t('dealers.mutationError')),
                })
              }
              onReject={() => setRejectOpen(true)}
              onSuspend={() => setSuspendOpen(true)}
              onReactivate={() => setReactivateOpen(true)}
            />

            <QueryBoundary query={showroomsQuery} loadingMessage={t('common.loading')}>
              {(showrooms) => {
                const ids = showrooms.map((showroom) => showroom.id);
                return (
                  <>
                    <ShowroomsSection showrooms={showrooms} />
                    <BranchesSection showroomIds={ids} />
                    <StaffSection showroomIds={ids} />
                    <VehiclesAndAppointmentsSection showroomIds={ids} />
                  </>
                );
              }}
            </QueryBoundary>

            <ActivitySection dealerId={dealer.id} showroomIds={showroomIds ?? []} />

            <ConfirmDialog
              open={rejectOpen}
              onClose={() => {
                setRejectOpen(false);
                setReason('');
              }}
              onConfirm={() =>
                reject.mutate(
                  { dealerId: dealer.id, reason },
                  {
                    onSuccess: () => {
                      toast.success(t('dealers.rejectSuccess'));
                      setRejectOpen(false);
                      setReason('');
                    },
                    onError: () => toast.error(t('dealers.mutationError')),
                  },
                )
              }
              title={t('dealers.reject.title', { name: dealer.business_name })}
              description={t('dealers.reject.description')}
              confirmLabel={t('dealers.reject.confirm')}
              variant="destructive"
              loading={reject.isPending}
              reason={{
                value: reason,
                onChange: setReason,
                label: t('dealers.reject.reasonLabel'),
                required: true,
              }}
            />

            <ConfirmDialog
              open={suspendOpen}
              onClose={() => {
                setSuspendOpen(false);
                setReason('');
              }}
              onConfirm={() =>
                suspend.mutate(
                  { dealerId: dealer.id, reason },
                  {
                    onSuccess: () => {
                      toast.success(t('dealers.suspendSuccess'));
                      setSuspendOpen(false);
                      setReason('');
                    },
                    onError: () => toast.error(t('dealers.mutationError')),
                  },
                )
              }
              title={t('dealers.suspend.title', { name: dealer.business_name })}
              description={t('dealers.suspend.description')}
              confirmLabel={t('dealers.suspend.confirm')}
              variant="destructive"
              loading={suspend.isPending}
              reason={{
                value: reason,
                onChange: setReason,
                label: t('dealers.suspend.reasonLabel'),
                required: true,
              }}
            />

            <ConfirmDialog
              open={reactivateOpen}
              onClose={() => setReactivateOpen(false)}
              onConfirm={() =>
                reactivate.mutate(dealer.id, {
                  onSuccess: () => {
                    toast.success(t('dealers.reactivateSuccess'));
                    setReactivateOpen(false);
                  },
                  onError: () => toast.error(t('dealers.mutationError')),
                })
              }
              title={t('dealers.reactivate.title', { name: dealer.business_name })}
              description={t('dealers.reactivate.description')}
              confirmLabel={t('dealers.reactivate.confirm')}
              loading={reactivate.isPending}
            />
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
