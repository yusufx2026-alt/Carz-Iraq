import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { RoleBadge } from '@/components/users/role-badge';
import { StatusBadge } from '@/components/users/status-badge';
import { UserAvatar } from '@/components/users/user-avatar';
import { useReactivateUser } from '@/features/users/useReactivateUser';
import { useSuspendUser } from '@/features/users/useSuspendUser';
import { useUser } from '@/features/users/useUser';
import { useUserActivity } from '@/features/users/useUserActivity';
import { useUserRelations } from '@/features/users/useUserRelations';
import { toast } from '@/stores/toastStore';
import type { Profile } from '@/types/profile';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

function ProfileSection({ user }: { user: Profile }) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('users.detail.profile')}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field
          label={t('users.detail.fullName')}
          value={user.full_name || t('users.detail.notProvided')}
        />
        <Field
          label={t('users.detail.email')}
          value={user.email || t('users.detail.notProvided')}
        />
        <Field
          label={t('users.detail.phone')}
          value={user.phone || t('users.detail.notProvided')}
        />
        <Field label={t('users.detail.role')} value={t(`roles.${user.role}`)} />
        <Field
          label={t('users.detail.createdAt')}
          value={new Date(user.created_at).toLocaleString()}
        />
        <Field
          label={t('users.detail.lastActive')}
          value={
            user.last_seen_at
              ? new Date(user.last_seen_at).toLocaleString()
              : t('users.detail.never')
          }
        />
      </CardContent>
    </Card>
  );
}

function AccountSection({
  user,
  onSuspend,
  onReactivate,
}: {
  user: Profile;
  onSuspend: () => void;
  onReactivate: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('users.detail.account')}
        </CardTitle>
        {user.status === 'SUSPENDED' ? (
          <Button variant="outline" size="sm" onClick={onReactivate}>
            {t('users.actions.reactivate')}
          </Button>
        ) : (
          <Button variant="outline" size="sm" onClick={onSuspend}>
            {t('users.actions.suspend')}
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div>
          <span className="text-xs text-muted-foreground">{t('users.detail.accountStatus')}</span>
          <div className="mt-1">
            <StatusBadge status={user.status} />
          </div>
        </div>
        {user.status_reason && (
          <Field label={t('users.detail.statusReason')} value={user.status_reason} />
        )}
      </CardContent>
    </Card>
  );
}

function RelatedDataSection({ user }: { user: Profile }) {
  const { t } = useTranslation();
  const relationsQuery = useUserRelations(user);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('users.detail.relatedData')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QueryBoundary query={relationsQuery} loadingMessage={t('common.loading')}>
          {(relations) => {
            if (relations.kind === 'customer') {
              return (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Field
                    label={t('users.detail.customer.favorites')}
                    value={String(relations.favoritesCount)}
                  />
                  <Field
                    label={t('users.detail.customer.appointments')}
                    value={String(relations.appointmentsCount)}
                  />
                  <Field
                    label={t('users.detail.customer.conversations')}
                    value={String(relations.conversationsCount)}
                  />
                  <Field
                    label={t('users.detail.customer.reports')}
                    value={String(relations.reportsCount)}
                  />
                </div>
              );
            }

            if (relations.kind === 'dealer') {
              if (relations.showrooms.length === 0) {
                return (
                  <p className="text-sm text-muted-foreground">
                    {t('users.detail.dealer.noShowroom')}
                  </p>
                );
              }
              return (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <Field
                      label={t('users.detail.dealer.showroom')}
                      value={relations.showrooms.map((showroom) => showroom.name).join(', ')}
                    />
                    <Field
                      label={t('users.detail.dealer.branches')}
                      value={String(relations.branchesCount)}
                    />
                    <Field
                      label={t('users.detail.dealer.vehicles')}
                      value={String(relations.vehiclesCount)}
                    />
                    <Field
                      label={t('users.detail.dealer.staff')}
                      value={String(relations.staffCount)}
                    />
                  </div>
                </div>
              );
            }

            if (relations.kind === 'staff') {
              return (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <Field
                    label={t('users.detail.staff.showroom')}
                    value={relations.showroomName || t('users.detail.notProvided')}
                  />
                  <Field label={t('users.detail.staff.staffRole')} value={relations.staffRole} />
                  <Field
                    label={t('users.detail.staff.staffStatus')}
                    value={relations.staffStatus}
                  />
                </div>
              );
            }

            return (
              <p className="text-sm text-muted-foreground">{t('users.detail.noRelatedData')}</p>
            );
          }}
        </QueryBoundary>
      </CardContent>
    </Card>
  );
}

function ActivitySection({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const activityQuery = useUserActivity(userId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-foreground">
          {t('users.detail.recentActivity')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QueryBoundary
          query={activityQuery}
          loadingMessage={t('common.loading')}
          isEmpty={(rows) => rows.length === 0}
          emptyTitle={t('users.detail.noActivity')}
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

export function UserDetailsPage() {
  const { t } = useTranslation();
  const { userId } = useParams<{ userId: string }>();
  const userQuery = useUser(userId);
  const suspendMutation = useSuspendUser();
  const reactivateMutation = useReactivateUser();
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [reactivateOpen, setReactivateOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');

  function confirmSuspend(user: Profile) {
    suspendMutation.mutate(
      { userId: user.id, reason: suspendReason },
      {
        onSuccess: () => {
          toast.success(t('users.suspendSuccess'));
          setSuspendOpen(false);
          setSuspendReason('');
        },
        onError: () => toast.error(t('users.mutationError')),
      },
    );
  }

  function confirmReactivate(user: Profile) {
    reactivateMutation.mutate(user.id, {
      onSuccess: () => {
        toast.success(t('users.reactivateSuccess'));
        setReactivateOpen(false);
      },
      onError: () => toast.error(t('users.mutationError')),
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/users"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('users.detail.backToUsers')}
      </Link>

      <QueryBoundary query={userQuery} loadingMessage={t('common.loading')}>
        {(user) => {
          const displayName = user.full_name || user.email || user.id;
          return (
            <>
              <div className="flex items-center gap-3">
                <UserAvatar
                  name={user.full_name}
                  avatarPath={user.avatar_url}
                  className="h-12 w-12"
                />
                <div>
                  <h1 className="text-lg font-semibold text-foreground">{displayName}</h1>
                  <div className="mt-1 flex items-center gap-2">
                    <RoleBadge role={user.role} />
                    <StatusBadge status={user.status} />
                  </div>
                </div>
              </div>

              <ProfileSection user={user} />
              <AccountSection
                user={user}
                onSuspend={() => setSuspendOpen(true)}
                onReactivate={() => setReactivateOpen(true)}
              />
              <RelatedDataSection user={user} />
              <ActivitySection userId={user.id} />

              <ConfirmDialog
                open={suspendOpen}
                onClose={() => {
                  setSuspendOpen(false);
                  setSuspendReason('');
                }}
                onConfirm={() => confirmSuspend(user)}
                title={t('users.suspend.title', { name: displayName })}
                description={t('users.suspend.description')}
                confirmLabel={t('users.suspend.confirm')}
                variant="destructive"
                loading={suspendMutation.isPending}
                reason={{
                  value: suspendReason,
                  onChange: setSuspendReason,
                  label: t('users.suspend.reasonLabel'),
                  required: true,
                }}
              />
              <ConfirmDialog
                open={reactivateOpen}
                onClose={() => setReactivateOpen(false)}
                onConfirm={() => confirmReactivate(user)}
                title={t('users.reactivate.title', { name: displayName })}
                description={t('users.reactivate.description')}
                confirmLabel={t('users.reactivate.confirm')}
                loading={reactivateMutation.isPending}
              />
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
