import { useTranslation } from 'react-i18next';

import type {
  AppointmentStatus,
  CarRequestResponseStatus,
  CarRequestStatus,
  DealerVerificationStatus,
  ListingStatus,
  PaymentStatus,
  ShowroomStatus,
  SubscriptionStatus,
} from '@/constants/statuses';

import { Badge, type BadgeProps } from './badge';

type Variant = NonNullable<BadgeProps['variant']>;

// One label lookup per domain, each a literal switch (not a templated i18n
// key) so every case is checked against the real resource file at compile
// time -- see src/i18n/i18next.d.ts. A small, fully-enumerable set per
// domain, unlike a fully dynamic dispatcher, so there's no reason to trade
// that safety away.

function listingLabel(t: ReturnType<typeof useTranslation>['t'], status: ListingStatus): string {
  switch (status) {
    case 'DRAFT':
      return t('car.status.DRAFT');
    case 'PENDING_REVIEW':
      return t('car.status.PENDING_REVIEW');
    case 'APPROVED':
      return t('car.status.APPROVED');
    case 'REJECTED':
      return t('car.status.REJECTED');
    case 'PUBLISHED':
      return t('car.status.PUBLISHED');
    case 'RESERVED':
      return t('car.status.RESERVED');
    case 'SOLD':
      return t('car.status.SOLD');
    case 'SUSPENDED':
      return t('car.status.SUSPENDED');
    case 'ARCHIVED':
      return t('car.status.ARCHIVED');
  }
}

const LISTING_VARIANT: Record<ListingStatus, Variant> = {
  DRAFT: 'secondary',
  PENDING_REVIEW: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  PUBLISHED: 'success',
  RESERVED: 'warning',
  SOLD: 'secondary',
  SUSPENDED: 'destructive',
  ARCHIVED: 'secondary',
};

function appointmentLabel(
  t: ReturnType<typeof useTranslation>['t'],
  status: AppointmentStatus,
): string {
  switch (status) {
    case 'PENDING':
      return t('appointment.status.PENDING');
    case 'CONFIRMED':
      return t('appointment.status.CONFIRMED');
    case 'RESCHEDULED':
      return t('appointment.status.RESCHEDULED');
    case 'COMPLETED':
      return t('appointment.status.COMPLETED');
    case 'CANCELLED':
      return t('appointment.status.CANCELLED');
    case 'DECLINED':
      return t('appointment.status.DECLINED');
    case 'NO_SHOW':
      return t('appointment.status.NO_SHOW');
  }
}

// RESCHEDULED renders as "warning," not "success": it means a dealer
// proposed a new time and it isn't binding until they re-confirm it (the
// transition table only allows RESCHEDULED -> CONFIRMED, never the other
// way around) -- see supabase/migrations/20260816091800_appointment_oversight.sql.
const APPOINTMENT_VARIANT: Record<AppointmentStatus, Variant> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  RESCHEDULED: 'warning',
  COMPLETED: 'secondary',
  CANCELLED: 'destructive',
  DECLINED: 'destructive',
  NO_SHOW: 'destructive',
};

function carRequestLabel(
  t: ReturnType<typeof useTranslation>['t'],
  status: CarRequestStatus,
): string {
  switch (status) {
    case 'OPEN':
      return t('carRequest.status.OPEN');
    case 'MATCHING':
      return t('carRequest.status.MATCHING');
    case 'RESPONSES_AVAILABLE':
      return t('carRequest.status.RESPONSES_AVAILABLE');
    case 'CLOSED':
      return t('carRequest.status.CLOSED');
    case 'EXPIRED':
      return t('carRequest.status.EXPIRED');
    case 'CANCELLED':
      return t('carRequest.status.CANCELLED');
  }
}

const CAR_REQUEST_VARIANT: Record<CarRequestStatus, Variant> = {
  OPEN: 'secondary',
  MATCHING: 'warning',
  RESPONSES_AVAILABLE: 'success',
  CLOSED: 'secondary',
  EXPIRED: 'destructive',
  CANCELLED: 'destructive',
};

function carRequestResponseLabel(
  t: ReturnType<typeof useTranslation>['t'],
  status: CarRequestResponseStatus,
): string {
  switch (status) {
    case 'SENT':
      return t('carRequest.responseStatus.SENT');
    case 'VIEWED':
      return t('carRequest.responseStatus.VIEWED');
    case 'ACCEPTED':
      return t('carRequest.responseStatus.ACCEPTED');
    case 'DECLINED':
      return t('carRequest.responseStatus.DECLINED');
    case 'WITHDRAWN':
      return t('carRequest.responseStatus.WITHDRAWN');
  }
}

const CAR_REQUEST_RESPONSE_VARIANT: Record<CarRequestResponseStatus, Variant> = {
  SENT: 'secondary',
  VIEWED: 'secondary',
  ACCEPTED: 'success',
  DECLINED: 'destructive',
  WITHDRAWN: 'secondary',
};

function dealerVerificationLabel(
  t: ReturnType<typeof useTranslation>['t'],
  status: DealerVerificationStatus,
): string {
  switch (status) {
    case 'PENDING':
      return t('dealer.verificationStatus.PENDING');
    case 'APPROVED':
      return t('dealer.verificationStatus.APPROVED');
    case 'REJECTED':
      return t('dealer.verificationStatus.REJECTED');
    case 'SUSPENDED':
      return t('dealer.verificationStatus.SUSPENDED');
  }
}

const DEALER_VERIFICATION_VARIANT: Record<DealerVerificationStatus, Variant> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  SUSPENDED: 'destructive',
};

function showroomLabel(t: ReturnType<typeof useTranslation>['t'], status: ShowroomStatus): string {
  switch (status) {
    case 'DRAFT':
      return t('showroom.status.DRAFT');
    case 'PENDING_REVIEW':
      return t('showroom.status.PENDING_REVIEW');
    case 'APPROVED':
      return t('showroom.status.APPROVED');
    case 'REJECTED':
      return t('showroom.status.REJECTED');
    case 'SUSPENDED':
      return t('showroom.status.SUSPENDED');
  }
}

const SHOWROOM_VARIANT: Record<ShowroomStatus, Variant> = {
  DRAFT: 'secondary',
  PENDING_REVIEW: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  SUSPENDED: 'destructive',
};

function subscriptionLabel(
  t: ReturnType<typeof useTranslation>['t'],
  status: SubscriptionStatus,
): string {
  switch (status) {
    case 'TRIALING':
      return t('billing.subscriptionStatus.TRIALING');
    case 'ACTIVE':
      return t('billing.subscriptionStatus.ACTIVE');
    case 'PAST_DUE':
      return t('billing.subscriptionStatus.PAST_DUE');
    case 'SUSPENDED':
      return t('billing.subscriptionStatus.SUSPENDED');
    case 'CANCELED':
      return t('billing.subscriptionStatus.CANCELED');
    case 'EXPIRED':
      return t('billing.subscriptionStatus.EXPIRED');
  }
}

const SUBSCRIPTION_VARIANT: Record<SubscriptionStatus, Variant> = {
  TRIALING: 'warning',
  ACTIVE: 'success',
  PAST_DUE: 'destructive',
  SUSPENDED: 'destructive',
  CANCELED: 'secondary',
  EXPIRED: 'destructive',
};

function paymentLabel(t: ReturnType<typeof useTranslation>['t'], status: PaymentStatus): string {
  switch (status) {
    case 'PENDING':
      return t('billing.paymentStatus.PENDING');
    case 'SUCCEEDED':
      return t('billing.paymentStatus.SUCCEEDED');
    case 'FAILED':
      return t('billing.paymentStatus.FAILED');
    case 'REFUNDED':
      return t('billing.paymentStatus.REFUNDED');
  }
}

const PAYMENT_VARIANT: Record<PaymentStatus, Variant> = {
  PENDING: 'warning',
  SUCCEEDED: 'success',
  FAILED: 'destructive',
  REFUNDED: 'secondary',
};

export type StatusBadgeProps =
  | { domain: 'listing'; status: ListingStatus; className?: string }
  | { domain: 'appointment'; status: AppointmentStatus; className?: string }
  | { domain: 'carRequest'; status: CarRequestStatus; className?: string }
  | { domain: 'carRequestResponse'; status: CarRequestResponseStatus; className?: string }
  | { domain: 'dealerVerification'; status: DealerVerificationStatus; className?: string }
  | { domain: 'showroom'; status: ShowroomStatus; className?: string }
  | { domain: 'subscription'; status: SubscriptionStatus; className?: string }
  | { domain: 'payment'; status: PaymentStatus; className?: string };

/** A single status -> (variant, translated label) mapping per domain, so no screen hand-picks a Badge variant ad hoc (every prior screen in this app did). Never relies on color alone: the label text always names the state too. */
export function StatusBadge(props: StatusBadgeProps) {
  const { t } = useTranslation();

  switch (props.domain) {
    case 'listing':
      return (
        <Badge
          variant={LISTING_VARIANT[props.status]}
          label={listingLabel(t, props.status)}
          className={props.className}
        />
      );
    case 'appointment':
      return (
        <Badge
          variant={APPOINTMENT_VARIANT[props.status]}
          label={appointmentLabel(t, props.status)}
          className={props.className}
        />
      );
    case 'carRequest':
      return (
        <Badge
          variant={CAR_REQUEST_VARIANT[props.status]}
          label={carRequestLabel(t, props.status)}
          className={props.className}
        />
      );
    case 'carRequestResponse':
      return (
        <Badge
          variant={CAR_REQUEST_RESPONSE_VARIANT[props.status]}
          label={carRequestResponseLabel(t, props.status)}
          className={props.className}
        />
      );
    case 'dealerVerification':
      return (
        <Badge
          variant={DEALER_VERIFICATION_VARIANT[props.status]}
          label={dealerVerificationLabel(t, props.status)}
          className={props.className}
        />
      );
    case 'showroom':
      return (
        <Badge
          variant={SHOWROOM_VARIANT[props.status]}
          label={showroomLabel(t, props.status)}
          className={props.className}
        />
      );
    case 'subscription':
      return (
        <Badge
          variant={SUBSCRIPTION_VARIANT[props.status]}
          label={subscriptionLabel(t, props.status)}
          className={props.className}
        />
      );
    case 'payment':
      return (
        <Badge
          variant={PAYMENT_VARIANT[props.status]}
          label={paymentLabel(t, props.status)}
          className={props.className}
        />
      );
  }
}
