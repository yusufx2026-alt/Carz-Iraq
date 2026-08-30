import { supabase } from '@/lib/supabase';

export type HealthStatus = 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'NOT_CONFIGURED';

export interface HealthCheckResult {
  status: HealthStatus;
  latencyMs: number | null;
  detail: string | null;
}

export interface PlatformHealth {
  database: HealthCheckResult;
  storage: HealthCheckResult;
  realtime: HealthCheckResult;
  backendFunctions: HealthCheckResult;
  paymentProvider: HealthCheckResult;
}

// Anything slower than this still answered correctly, but slowly enough to
// flag -- distinguishes DEGRADED from a hard UNAVAILABLE, which is only ever
// a real error/timeout, never guessed.
const DEGRADED_LATENCY_MS = 1500;
const REALTIME_TIMEOUT_MS = 5000;

function fromLatency(latencyMs: number): HealthStatus {
  return latencyMs > DEGRADED_LATENCY_MS ? 'DEGRADED' : 'HEALTHY';
}

/** A real, cheap read through PostgREST -- proves the database is reachable and answering, not a fabricated "up" flag. */
async function checkDatabase(): Promise<HealthCheckResult> {
  const start = performance.now();
  const { error } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .limit(1);
  const latencyMs = Math.round(performance.now() - start);
  if (error) return { status: 'UNAVAILABLE', latencyMs, detail: error.message };
  return { status: fromLatency(latencyMs), latencyMs, detail: null };
}

/** Lists one real, existing public bucket (see lib/storage.ts) -- a genuine Storage API round trip. */
async function checkStorage(): Promise<HealthCheckResult> {
  const start = performance.now();
  const { error } = await supabase.storage.from('car-images').list('', { limit: 1 });
  const latencyMs = Math.round(performance.now() - start);
  if (error) return { status: 'UNAVAILABLE', latencyMs, detail: error.message };
  return { status: fromLatency(latencyMs), latencyMs, detail: null };
}

/**
 * Opens a throwaway channel and waits for the actual SUBSCRIBED
 * confirmation from the Realtime socket -- not an assumption based on the
 * client object existing. Cleans itself up either way.
 */
function checkRealtime(): Promise<HealthCheckResult> {
  return new Promise((resolve) => {
    const start = performance.now();
    let settled = false;
    const channel = supabase.channel(`platform-health-${Date.now()}`);

    function finish(result: HealthCheckResult) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      void supabase.removeChannel(channel);
      resolve(result);
    }

    const timeout = setTimeout(() => {
      finish({
        status: 'UNAVAILABLE',
        latencyMs: Math.round(performance.now() - start),
        detail: 'Timed out waiting to subscribe.',
      });
    }, REALTIME_TIMEOUT_MS);

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        const latencyMs = Math.round(performance.now() - start);
        finish({ status: fromLatency(latencyMs), latencyMs, detail: null });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        finish({
          status: 'UNAVAILABLE',
          latencyMs: Math.round(performance.now() - start),
          detail: status,
        });
      }
      // CLOSED also fires as a side effect of finish()'s own removeChannel()
      // call once already settled -- not a failure signal at that point.
    });
  });
}

/**
 * A real RPC round trip through a SECURITY DEFINER function
 * (is_marketplace_open(), STABLE and side-effect-free) -- proves the same
 * RPC path every admin mutation depends on is actually reachable, not a
 * fabricated "functions are fine" flag.
 */
async function checkBackendFunctions(): Promise<HealthCheckResult> {
  const start = performance.now();
  const { error } = await supabase.rpc('is_marketplace_open');
  const latencyMs = Math.round(performance.now() - start);
  if (error) return { status: 'UNAVAILABLE', latencyMs, detail: error.message };
  return { status: fromLatency(latencyMs), latencyMs, detail: null };
}

/** No payment gateway is integrated anywhere in this schema (see docs/ARCHITECTURE.md) -- there is nothing to check, so this is a static, honestly-labeled state, never a fabricated "healthy." */
function checkPaymentProvider(): HealthCheckResult {
  return { status: 'NOT_CONFIGURED', latencyMs: null, detail: null };
}

export async function checkPlatformHealth(): Promise<PlatformHealth> {
  const [database, storage, realtime, backendFunctions] = await Promise.all([
    checkDatabase(),
    checkStorage(),
    checkRealtime(),
    checkBackendFunctions(),
  ]);
  return { database, storage, realtime, backendFunctions, paymentProvider: checkPaymentProvider() };
}
