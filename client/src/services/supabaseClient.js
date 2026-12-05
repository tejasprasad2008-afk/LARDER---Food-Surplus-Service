import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabaseUrl = '';
try {
  supabaseUrl = rawUrl ? new URL(rawUrl).origin : '';
} catch {
  supabaseUrl = '';
}

/**
 * Client-side Supabase instance used ONLY for signing in and signing out.
 * Returns null if env vars are not set.
 */
export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;
