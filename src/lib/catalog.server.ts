import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

// Anonymous, RLS-bound client: public catalog reads only ever see published, customer-safe rows.
export function publicCatalogClient(): SupabaseClient<Database> {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (url === undefined || key === undefined) { throw new Error('Catalog is unavailable'); }
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const headers = new Headers(init?.headers); if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) { headers.delete('Authorization'); } headers.set('apikey', key); return fetch(input, { ...init, headers }); } } });
}
