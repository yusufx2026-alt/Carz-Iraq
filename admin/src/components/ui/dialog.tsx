import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';

import { cn } from '@/utils/cn';

import { Button } from './button';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * Built on the native <dialog> element rather than a hand-rolled overlay:
 * showModal()/close() give focus trapping, Escape-to-close, and a
 * ::backdrop for free, which is exactly the "accessible dialogs, focus
 * management" requirement (Prompt 16 §45) without a bug-prone custom
 * implementation.
 */
export function Dialog({ open, onClose, title, description, children, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogEl = ref.current;
    if (!dialogEl) return;
    if (open && !dialogEl.open) dialogEl.showModal();
    if (!open && dialogEl.open) dialogEl.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      onClick={(event) => {
        // Clicking the ::backdrop fires a click on the <dialog> itself
        // (not a descendant) -- treat that as "click outside to dismiss".
        if (event.target === ref.current) onClose();
      }}
      className={cn(
        'w-full max-w-md rounded-lg border border-border bg-card p-0 text-card-foreground backdrop:bg-foreground/40',
        className,
      )}
      aria-labelledby="dialog-title"
    >
      <div className="flex items-start justify-between gap-4 border-b border-border p-5">
        <div className="flex flex-col gap-1">
          <h2 id="dialog-title" className="text-base font-semibold text-foreground">
            {title}
          </h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'destructive';
  loading?: boolean;
  /** Renders a required-reason textarea (suspend/reject flows) and disables confirm until it's non-blank. */
  reason?: { value: string; onChange: (value: string) => void; label?: string; required?: boolean };
  children?: ReactNode;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  loading = false,
  reason,
  children,
}: ConfirmDialogProps) {
  const reasonMissing = !!reason?.required && reason.value.trim() === '';

  return (
    <Dialog open={open} onClose={onClose} title={title} description={description}>
      <div className="flex flex-col gap-4">
        {children}
        {reason && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-dialog-reason" className="text-sm font-medium text-foreground">
              {reason.label ?? 'Reason'}
              {reason.required && (
                <span className="ms-1 text-destructive" aria-hidden="true">
                  *
                </span>
              )}
            </label>
            <textarea
              id="confirm-dialog-reason"
              rows={3}
              value={reason.value}
              onChange={(event) => reason.onChange(event.target.value)}
              required={reason.required}
              className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'destructive' ? 'destructive' : 'default'}
            onClick={onConfirm}
            loading={loading}
            disabled={reasonMissing}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
