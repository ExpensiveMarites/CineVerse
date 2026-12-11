import { createClient } from "@supabase/supabase-js";

// Set these in .env.local (and in Vercel > Settings > Environment Variables).
// The anon key is meant to be public; your data is protected by the
// row level security rules in supabase/schema.sql.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// null when not configured: the site then works as before, without sign-in.
export const supabase = url && anonKey ? createClient(url, anonKey) : null;
export const isAuthEnabled = Boolean(supabase);
