import { createClient } from '@supabase/supabase-js';
import { config } from './env.js';

let adminClient = null;

/**
 * Returns a server-only Supabase admin client using the service-role key.
 * Returns null if SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY are not configured.
 * @returns {import('@supabase/supabase-js').SupabaseClient | null}
 */
export function getSupabaseAdmin() {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    return null;
  }

  if (!adminClient) {
    const originUrl = new URL(config.supabaseUrl).origin;
    adminClient = createClient(originUrl, config.supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return adminClient;
}
