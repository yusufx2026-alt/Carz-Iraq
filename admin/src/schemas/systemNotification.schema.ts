import { z } from 'zod';

const MAX_TITLE_LENGTH = 120;
const MAX_MESSAGE_LENGTH = 2000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const systemNotificationSchema = z
  .object({
    titleEn: z.string().trim().min(1, 'English title is required.').max(MAX_TITLE_LENGTH),
    titleAr: z.string().trim().min(1, 'Arabic title is required.').max(MAX_TITLE_LENGTH),
    messageEn: z.string().trim().min(1, 'English message is required.').max(MAX_MESSAGE_LENGTH),
    messageAr: z.string().trim().min(1, 'Arabic message is required.').max(MAX_MESSAGE_LENGTH),
    priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'CRITICAL']),
    audience: z.enum(['ALL_USERS', 'CUSTOMERS', 'DEALERS', 'SPECIFIC_USER', 'SPECIFIC_DEALER']),
    targetProfileId: z.string().trim().optional(),
    targetDealerId: z.string().trim().optional(),
    scheduledAt: z.string().trim().optional(),
    expiresAt: z.string().trim().optional(),
    sendNow: z.boolean(),
  })
  .refine(
    (data) =>
      data.audience !== 'SPECIFIC_USER' ||
      (!!data.targetProfileId && UUID_RE.test(data.targetProfileId)),
    { message: 'Enter a valid target user ID.', path: ['targetProfileId'] },
  )
  .refine(
    (data) =>
      data.audience !== 'SPECIFIC_DEALER' ||
      (!!data.targetDealerId && UUID_RE.test(data.targetDealerId)),
    { message: 'Enter a valid target dealer ID.', path: ['targetDealerId'] },
  )
  .refine((data) => data.sendNow || !!data.scheduledAt, {
    message: 'Choose a schedule time, or send now.',
    path: ['scheduledAt'],
  })
  .refine(
    (data) =>
      !data.expiresAt || !data.scheduledAt || new Date(data.expiresAt) > new Date(data.scheduledAt),
    { message: 'Expiration must be after the scheduled time.', path: ['expiresAt'] },
  );

export type SystemNotificationFormInput = z.infer<typeof systemNotificationSchema>;
