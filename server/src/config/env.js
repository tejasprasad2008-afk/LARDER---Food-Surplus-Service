import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: new URL('../../../.env', import.meta.url).pathname });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().optional(),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  GOOGLE_GEOCODING_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.8-flash'),
});

/**
 * Validates environment variables at startup and fails loudly on invalid configuration.
 * @param {Record<string, string | undefined>} [rawEnv] - Optional env object for testing.
 * @returns {object} Validated configuration object.
 */
export function loadConfig(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const data = parsed.data;
  const corsOrigins = data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv: data.NODE_ENV,
    port: data.PORT,
    corsOrigins,
    databaseUrl: data.DATABASE_URL || '',
    supabaseUrl: data.SUPABASE_URL || '',
    supabaseAnonKey: data.SUPABASE_ANON_KEY || '',
    supabaseServiceRoleKey: data.SUPABASE_SERVICE_ROLE_KEY || '',
    googleGeocodingApiKey: data.GOOGLE_GEOCODING_API_KEY || '',
    geminiApiKey: data.GEMINI_API_KEY || '',
    geminiModel: data.GEMINI_MODEL,
  };
}

export const config = loadConfig();
