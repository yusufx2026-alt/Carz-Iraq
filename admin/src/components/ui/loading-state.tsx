import { Spinner } from './spinner';

export function LoadingState({ message }: { message?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 py-16">
      <Spinner className="h-6 w-6" />
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
    </div>
  );
}
