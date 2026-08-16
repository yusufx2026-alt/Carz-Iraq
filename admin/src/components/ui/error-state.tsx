import { AlertTriangle } from 'lucide-react';

import { AppError } from '@/utils/errors';

import { Button } from './button';

export interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
}

/** Never renders the raw error -- only AppError.message, which is already written to be user-safe (see utils/errors.ts). */
export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const message =
    error instanceof AppError ? error.message : 'Something unexpected happened. Please try again.';

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 py-16">
      <AlertTriangle className="h-10 w-10 text-destructive" aria-hidden="true" />
      <p className="max-w-sm text-center text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry} className="mt-2">
          Retry
        </Button>
      )}
    </div>
  );
}
