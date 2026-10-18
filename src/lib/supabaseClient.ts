import { createClient } from '@supabase/supabase-js';

// ✅ Fallback en dur pour éviter l'erreur "supabaseUrl is required"
const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  'https://xfhdqtjudccfkhonyple.supabase.co';

const SUPABASE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_KEY ||
  'sb_publishable_5VELnIk7dpWR1GcCtjvhGg_A3flMCnS';

console.log('🔑 supabaseClient.js →', SUPABASE_URL);

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);