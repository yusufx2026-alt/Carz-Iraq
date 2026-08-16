import { getPublicUrl } from '@/lib/storage';
import { cn } from '@/utils/cn';

function initialsFrom(name: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

export function UserAvatar({
  name,
  avatarPath,
  className,
}: {
  name: string | null;
  avatarPath: string | null;
  className?: string;
}) {
  if (avatarPath) {
    return (
      <img
        src={getPublicUrl('avatars', avatarPath)}
        alt=""
        className={cn('h-8 w-8 rounded-full object-cover', className)}
      />
    );
  }

  return (
    <div
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground',
        className,
      )}
      aria-hidden="true"
    >
      {initialsFrom(name)}
    </div>
  );
}
