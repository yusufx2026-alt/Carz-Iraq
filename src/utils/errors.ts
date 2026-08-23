export type AppErrorCode =
  | 'VALIDATION_ERROR'
  | 'AUTHENTICATION_ERROR'
  | 'AUTHORIZATION_ERROR'
  | 'NETWORK_ERROR'
  | 'DATABASE_ERROR'
  | 'STORAGE_ERROR'
  | 'NOT_FOUND'
  | 'UNKNOWN_ERROR';

/**
 * The one error shape the rest of the app is allowed to show to a user.
 * Every Supabase/network/validation failure gets normalized into this via
 * toAppError() before it reaches UI state, so screens never have to know
 * about PostgrestError vs AuthError vs a bare TypeError, and never
 * accidentally render a raw Postgres message (constraint names, column
 * names) to an end user.
 */
export class AppError extends Error {
  readonly code: AppErrorCode;
  /** The original error, kept for logging/debugging -- never shown to the user. */
  readonly cause?: unknown;

  constructor(code: AppErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
  }
}

interface PostgrestLikeError {
  message: string;
  details: string | null;
  hint: string | null;
  code: string;
}

function isPostgrestLikeError(error: unknown): error is PostgrestLikeError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    'code' in error &&
    'details' in error &&
    'hint' in error
  );
}

function isSupabaseAuthError(error: unknown): error is Error & { status?: number } {
  return (
    error instanceof Error &&
    (error.name === 'AuthApiError' || error.name === 'AuthRetryableFetchError')
  );
}

function isSupabaseStorageError(error: unknown): error is Error {
  return error instanceof Error && error.name === 'StorageApiError';
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError && /network|fetch/i.test(error.message)) return true;
  // AbortError: our own request-timeout wrapper (src/lib/supabase/client.ts)
  // aborting a stalled request -- from the user's perspective this is
  // exactly the same "couldn't reach the server" situation as a network
  // failure, not a bug to report as "unexpected".
  return error instanceof Error && error.name === 'AbortError';
}

/** Postgres error codes we give a specific, friendly message for. Anything else falls back to a generic one. */
const POSTGRES_CODE_MESSAGES: Record<string, string> = {
  '23505': 'That value is already in use.',
  '23503': 'This action refers to something that no longer exists.',
  '23514': "That value doesn't meet the requirements for this field.",
  '42501': "You don't have permission to do that.",
};

/** Normalizes any thrown error (Supabase, network, or otherwise) into an AppError safe to show to a user. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (isPostgrestLikeError(error)) {
    if (error.code === '42501') {
      return new AppError('AUTHORIZATION_ERROR', POSTGRES_CODE_MESSAGES['42501']!, error);
    }
    // P0001 is a plain PL/pgSQL `raise exception` -- every trigger/RPC in
    // this codebase that raises one writes the message specifically to be
    // shown to the end user (e.g. "You can have at most N active car
    // requests at a time."), unlike other Postgres codes which are
    // implementation details that should stay generic.
    if (error.code === 'P0001') {
      return new AppError('VALIDATION_ERROR', error.message, error);
    }
    const friendly = POSTGRES_CODE_MESSAGES[error.code];
    if (friendly) return new AppError('VALIDATION_ERROR', friendly, error);
    return new AppError(
      'DATABASE_ERROR',
      'Something went wrong saving your data. Please try again.',
      error,
    );
  }

  if (isSupabaseAuthError(error)) {
    // Supabase Auth error messages ("Invalid login credentials", "User already
    // registered", ...) are already written to be shown to end users.
    return new AppError('AUTHENTICATION_ERROR', error.message, error);
  }

  if (isSupabaseStorageError(error)) {
    return new AppError(
      'STORAGE_ERROR',
      'There was a problem uploading or loading a file. Please try again.',
      error,
    );
  }

  if (isNetworkError(error)) {
    return new AppError(
      'NETWORK_ERROR',
      'No internet connection. Please check your network and try again.',
      error,
    );
  }

  if (error instanceof Error) {
    return new AppError('UNKNOWN_ERROR', 'Something unexpected happened. Please try again.', error);
  }

  return new AppError('UNKNOWN_ERROR', 'Something unexpected happened. Please try again.', error);
}
