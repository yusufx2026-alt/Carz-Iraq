import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import { useFindProfileForInvite, useInviteStaff } from '@/features/showrooms/useShowroomStaff';
import type { StaffRoleEnum } from '@/types/database.types';
import { toAppError } from '@/utils/errors';

const STAFF_ROLES: StaffRoleEnum[] = ['SALES_AGENT', 'MANAGER'];

export default function InviteStaffScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { activeShowroomId } = useActiveShowroomId();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRoleEnum>('SALES_AGENT');
  const [notFound, setNotFound] = useState(false);
  const [found, setFound] = useState<{ id: string; fullName: string | null } | null>(null);

  const lookupMutation = useFindProfileForInvite();
  const inviteMutation = useInviteStaff(activeShowroomId ?? '');

  const roleOptions: SelectOption<StaffRoleEnum>[] = STAFF_ROLES.map((value) => ({
    value,
    label: t(`dealerShowroom.staffRole.${value}`),
  }));

  const lookup = () => {
    if (!email.trim()) return;
    setNotFound(false);
    setFound(null);
    lookupMutation.mutate(email.trim(), {
      onSuccess: (result) => {
        if (result) setFound({ id: result.id, fullName: result.fullName });
        else setNotFound(true);
      },
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const sendInvite = () => {
    if (!found || !userId || !activeShowroomId) return;
    inviteMutation.mutate(
      { profileId: found.id, role, invitedBy: userId },
      {
        onSuccess: () => {
          toast.success(t('dealerShowroom.inviteSentTitle'), t('dealerShowroom.inviteSentBody'));
          router.back();
        },
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerShowroom.inviteStaff') }} />
      <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
        <Text variant="caption">{t('dealerShowroom.inviteSubtitle')}</Text>
        <Input
          label={t('dealerShowroom.inviteEmailLabel')}
          placeholder={t('dealerShowroom.inviteEmailPlaceholder')}
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setFound(null);
            setNotFound(false);
          }}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Button
          variant="outline"
          label={t('dealerShowroom.inviteLookupButton')}
          onPress={lookup}
          loading={lookupMutation.isPending}
          disabled={!email.trim()}
        />

        {notFound && (
          <Alert
            variant="warning"
            title={t('dealerShowroom.inviteNotFoundTitle')}
            description={t('dealerShowroom.inviteNotFoundBody')}
          />
        )}

        {found && (
          <Card>
            <CardContent className="gap-3">
              <Text variant="label">{found.fullName || t('dealerShowroom.unknownStaffName')}</Text>
              <Select
                label={t('dealerShowroom.inviteRoleLabel')}
                options={roleOptions}
                value={role}
                onChange={setRole}
              />
              <Button
                label={t('dealerShowroom.inviteSendButton')}
                onPress={sendInvite}
                loading={inviteMutation.isPending}
              />
            </CardContent>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}
