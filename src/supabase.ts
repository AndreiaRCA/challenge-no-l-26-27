import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://ozwjhtxdbismzqruafcp.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_1Q1Qw_jv_q3pZK5d2je8Ww_5MMtNq-I';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
