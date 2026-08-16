import { z } from 'zod';

/**
 * All VITE_* variables are bundled into the renderer and are readable by
 * anyone who inspects the packaged app -- only ever put public-safe config
 * here. Same rule as the mobile app's src/config/env.ts; see that file's
 * comment for why the anon key is safe to ship and the service_role key
 * never is.
 */
const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url({ message: 'VITE_SUPABASE_URL must be a valid URL' }),
  VITE_SUPABASE_ANON_KEY: z.string().min(1, 'VITE_SUPABASE_ANON_KEY is required'),
  VITE_APP_ENV: z.enum(['development', 'production']).default('development'),
});

function loadEnv() {
  const parsed = envSchema.safeParse({
    VITE_SUPABASE_URL: import.meta.env['VITE_SUPABASE_URL'],
    VITE_SUPABASE_ANON_KEY: import.meta.env['VITE_SUPABASE_ANON_KEY'],
    VITE_APP_ENV: import.meta.env['VITE_APP_ENV'],
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Invalid or missing environment configuration:\n${issues}\n\nCopy .env.example to .env and fill in your Supabase project values.`,
    );
  }

  return parsed.data;
}

export const env = loadEnv();

export const isProduction = env.VITE_APP_ENV === 'production';
