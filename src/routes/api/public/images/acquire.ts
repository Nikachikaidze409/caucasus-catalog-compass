import { createFileRoute } from '@tanstack/react-router';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import { hasImageSignature } from '@/lib/enrichment-safety';

export const Route = createFileRoute('/api/public/images/acquire')({
  server: { handlers: { POST: async ({ request }) => {
    try {
      const token = /^Bearer ([^\s,]+)$/u.exec(request.headers.get('authorization') ?? '')?.[1];
      if (token === undefined) { return new Response('Unauthorized', { status: 401 }); }
      const key = process.env['SUPABASE_PUBLISHABLE_KEY'] ?? '';
      const supabase = createClient<Database>(process.env['SUPABASE_URL'] ?? '', key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { apikey: key, Authorization: `Bearer ${token}` } } });
      const user = await supabase.auth.getUser(token);
      if (user.error !== null) { return new Response('Unauthorized', { status: 401 }); }
      const role = await supabase.rpc('has_role', { _user_id: user.data.user.id, _role: 'admin' });
      if (role.data !== true) { return new Response('Administrator permission required', { status: 403 }); }
      const input = z.object({ id: z.uuid() }).parse(await request.json());
      const suggestion = await supabase.from('enrichment_suggestions').select('value').eq('id', input.id).eq('kind', 'image').eq('status', 'pending').single();
      if (suggestion.error !== null) { return new Response('Suggestion not found', { status: 404 }); }
      const { downloadPublicSource } = await import('@/lib/source-fetch.server');
      const downloaded = await downloadPublicSource(z.string().parse(suggestion.data.value), 'image/jpeg,image/png,image/webp', 10_000_000);
      if (!hasImageSignature(downloaded.bytes, downloaded.contentType)) { return new Response('Only valid JPEG, PNG or WebP images can be acquired', { status: 400 }); }
      const body = new ArrayBuffer(downloaded.bytes.byteLength);
      new Uint8Array(body).set(downloaded.bytes);
      return new Response(body, { headers: { 'content-type': downloaded.contentType, 'content-length': String(body.byteLength), 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
    } catch (error) {
      return new Response(error instanceof Error ? error.message : 'Image acquisition failed', { status: 400, headers: { 'cache-control': 'no-store' } });
    }
  } } },
});
