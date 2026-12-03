import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

// Permanent public address for a product photo: /api/public/images/<id> (add ?size=thumb for the small version).
// Serves image bytes only; supplier source links and other private fields are never returned.
const idSchema = z.uuid();

export const Route = createFileRoute('/api/public/images/$imageId')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const id = idSchema.safeParse(params.imageId);
        if (!id.success) { return new Response('Not found', { status: 404 }); }
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const { data } = await supabaseAdmin.from('product_images').select('storage_path,thumb_path').eq('id', id.data).maybeSingle();
        if (data === null) { return new Response('Not found', { status: 404 }); }
        const thumb = new URL(request.url).searchParams.get('size') === 'thumb';
        const file = await supabaseAdmin.storage.from('product-images').download(thumb ? data.thumb_path : data.storage_path);
        if (file.error !== null) { return new Response('Not found', { status: 404 }); }
        return new Response(file.data.stream(), { headers: { 'content-type': file.data.type === '' ? 'image/webp' : file.data.type, 'cache-control': 'public, max-age=31536000, immutable' } });
      },
    },
  },
});
