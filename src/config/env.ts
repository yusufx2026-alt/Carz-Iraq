import { z } from 'zod';

/**
 * All EXPO_PUBLIC_* variables are bundled into the client and are readable by
 * anyone who inspects the app -- only ever put public-safe config here. The
 * Supabase anon key is designed to be public; it identifies the project, and
 * every table it can touch is gated by Row Level Security. The service_role
 * key must NEVER appear in this file, in any EXPO_PUBLIC_* variable, or
 * anywhere else in this app.
 *
 * Validating at startup (instead of trusting `process.env.X!`) turns a
 * silent "undefined is not a URL" runtime crash deep in the Supabase client
 * into one clear error message pointing at the missing .env entry.
 */
const envSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z
    .string()
    .url({ message: 'EXPO_PUBLIC_SUPABASE_URL must be a valid URL' }),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'EXPO_PUBLIC_SUPABASE_ANON_KEY is required'),
  EXPO_PUBLIC_APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
});

function loadEnv() {
  const parsed = envSchema.safeParse({
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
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

export const isProduction = env.EXPO_PUBLIC_APP_ENV === 'production';
export const isDevelopment = env.EXPO_PUBLIC_APP_ENV === 'development';
