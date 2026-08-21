import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

import { useToastStore } from '@/stores/toastStore';
import { cn } from '@/utils/cn';

const VARIANT_ICON = {
  default: Info,
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  destructive: AlertTriangle,
} as const;

const VARIANT_STYLE = {
  default: 'border-border bg-card text-card-foreground',
  info: 'border-border bg-card text-card-foreground',
  success: 'border-success/30 bg-success/10 text-foreground',
  warning: 'border-warning/30 bg-warning/10 text-foreground',
  destructive: 'border-destructive/30 bg-destructive/10 text-foreground',
} as const;

/** Mounted once at the app root; every toast() call anywhere renders here. */
export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-4 end-4 z-50 flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map((toastItem) => {
        const Icon = VARIANT_ICON[toastItem.variant];
        return (
          <div
            key={toastItem.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-lg border p-4 shadow-lg',
              VARIANT_STYLE[toastItem.variant],
            )}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-sm font-semibold">{toastItem.title}</p>
              {toastItem.description && (
                <p className="mt-0.5 text-xs text-muted-foreground">{toastItem.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toastItem.id)}
              aria-label="Dismiss notification"
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
