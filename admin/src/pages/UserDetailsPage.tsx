import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  ArrowLeft,
  Building2,
  Clock,
  ShieldOff,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';

import { DealerVerificationBadge } from '@/components/dealers/dealer-verification-badge';
import { RoleBadge } from '@/components/users/role-badge';
import { StatusBadge } from '@/components/users/status-badge';
import { UserAvatar } from '@/components/users/user-avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/common/EmptyState';
import { useReactivateUser } from '@/features/users/useReactivateUser';
import { useSuspendUser } from '@/features/users/useSuspendUser';
import { useUser } from '@/features/users/useUser';
import { useUserActivity } from '@/features/users/useUserActivity';
import { useUserRelations } from '@/features/users/useUserRelations';
import { toast } from '@/stores/toastStore';

export const UserDetailsPage: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: user, isLoading } = useUser(id);
  const relationsQuery = useUserRelations(user);
  const activityQuery = useUserActivity(id);

  const suspendMutation = useSuspendUser();
  const reactivateMutation = useReactivateUser();
  const [suspendReason, setSuspendReason] = useState('');
  const [confirmingSuspend, setConfirmingSuspend] = useState(false);
  const [confirmingReactivate, setConfirmingReactivate] = useState(false);

  if (isLoading) {
    return (
      <div className="py-24 text-center text-slate-400 text-sm flex flex-col items-center justify-center gap-3">
        <div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
        <span>Loading user profile...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-6">
        <EmptyState
          icon={User}
          title="User Not Found"
          description="The requested user account does not exist or has been deleted."
          actionLabel="Back to Users"
          onAction={() => navigate('/users')}
        />
      </div>
    );
  }

  const relations = relationsQuery.data;
  const isSuspended = user.status === 'SUSPENDED';

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-6">
      {/* Back Button */}
      <button
        onClick={() => navigate('/users')}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Users List / العودة للمستخدمين
      </button>

      {/* Main Profile Header Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <UserAvatar
            name={user.full_name}
            avatarPath={user.avatar_url}
            className="h-16 w-16 text-xl"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {user.full_name || 'No Name Provided'}
              </h1>
              <StatusBadge status={user.status} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
              User ID: {user.id}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <RoleBadge role={user.role} />
          {isSuspended ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmingReactivate(true)}
              className="flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Reactivate
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmingSuspend(true)}
              className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30"
            >
              <ShieldOff className="w-3.5 h-3.5" /> Suspend
            </Button>
          )}
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contact Info Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-red-500" />
            Contact & Account Information
          </h3>

          <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Email Address:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{user.email || 'N/A'}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Phone Number:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{user.phone || 'Not recorded'}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Registered On:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            {isSuspended && user.status_reason && (
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Suspension Reason:</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 text-right">
                  {user.status_reason}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Dealership / Customer relations */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-red-500" />
            {relations?.kind === 'customer' ? 'Marketplace Activity' : 'Dealership Association'}
          </h3>

          {relationsQuery.isLoading ? (
            <div className="py-6 text-center text-xs text-slate-400">Loading…</div>
          ) : relations?.kind === 'dealer' ? (
            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Business Name:</span>
                <span className="font-bold text-slate-900 dark:text-white">{relations.businessName || '—'}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Verification:</span>
                <DealerVerificationBadge status={relations.verificationStatus} />
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Showrooms:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{relations.showrooms.length}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Branches:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{relations.branchesCount}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Vehicle Listings:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{relations.vehiclesCount}</span>
              </div>
              {relations.dealerId && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-2 flex items-center justify-center gap-1.5"
                  onClick={() => navigate(`/dealers/${relations.dealerId}`)}
                >
                  <ExternalLink className="w-3.5 h-3.5" /> View Dealer Profile
                </Button>
              )}
            </div>
          ) : relations?.kind === 'customer' ? (
            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Saved Favorites:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{relations.favoritesCount}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Reports Filed:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{relations.reportsCount}</span>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-slate-500">
              This account is a platform administrator with no dealership or customer activity.
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Clock className="w-4 h-4 text-red-500" />
          Recent Account Activity
        </h3>

        {activityQuery.isLoading ? (
          <div className="py-6 text-center text-xs text-slate-400">Loading…</div>
        ) : !activityQuery.data || activityQuery.data.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            No role or status changes have been recorded for this account.
          </div>
        ) : (
          <ul className="space-y-2 text-xs">
            {activityQuery.data.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200">{entry.action}</span>
                <span className="text-slate-400">{new Date(entry.created_at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={confirmingSuspend}
        onClose={() => {
          setConfirmingSuspend(false);
          setSuspendReason('');
        }}
        onConfirm={() => {
          suspendMutation.mutate(
            { userId: user.id, reason: suspendReason },
            {
              onSuccess: () => {
                toast.success(t('users.suspendSuccess'));
                setConfirmingSuspend(false);
                setSuspendReason('');
              },
              onError: () => toast.error(t('users.mutationError')),
            },
          );
        }}
        title={t('users.suspend.title', { name: user.full_name || user.email || '' })}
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
        open={confirmingReactivate}
        onClose={() => setConfirmingReactivate(false)}
        onConfirm={() => {
          reactivateMutation.mutate(user.id, {
            onSuccess: () => {
              toast.success(t('users.reactivateSuccess'));
              setConfirmingReactivate(false);
            },
            onError: () => toast.error(t('users.mutationError')),
          });
        }}
        title={t('users.reactivate.title', { name: user.full_name || user.email || '' })}
        description={t('users.reactivate.description')}
        confirmLabel={t('users.reactivate.confirm')}
        loading={reactivateMutation.isPending}
      />
    </div>
  );
};

export default UserDetailsPage;
