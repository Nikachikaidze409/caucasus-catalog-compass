import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { translationsSchema } from './admin-data';
import { publicSourceUrl, verifyFact } from './enrichment-safety';
import type { Translations } from './admin-data';

const localeList = ['ka', 'en', 'ru'] as const;
const languageName = { ka: 'Georgian', en: 'English', ru: 'Russian' } as const;

async function assertAdmin(supabase: Readonly<{ rpc: (fn: 'has_role', args: { _user_id: string; _role: 'admin' }) => PromiseLike<{ data: boolean | null }> }>, userId: string): Promise<void> {
  const { data } = await supabase.rpc('has_role', { _user_id: userId, _role: 'admin' });
  if (data !== true) { throw new Error('Administrator permission required'); }
}

const translationOut = z.object({ title: z.string(), description: z.string() });
const translationJson = { type: 'object', additionalProperties: false, required: ['title', 'description'], properties: { title: { type: 'string' }, description: { type: 'string' } } };

// Fills empty or unapproved translations from the best available source language. Results stay unapproved.
export const translateProducts = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ ids: z.array(z.uuid()).min(1).max(20), locales: z.array(z.enum(localeList)).min(1) }))
  .handler(async ({ data, context }): Promise<{ translated: number; failed: number }> => {
    await assertAdmin(context.supabase, context.userId);
    const { aiJson } = await import('./ai.server');
    const counts = { translated: 0, failed: 0 };
    const { data: rows, error } = await context.supabase.from('products').select('id,title,brand,model,specs,translations').in('id', data.ids);
    if (error !== null) { throw new Error(error.message); }
    const jobs = rows.flatMap((row) => data.locales.map((target) => ({ row, target })));
    const results = await jobs.reduce<Promise<Map<string, Translations>>>(async (previous, { row, target }) => {
      const done = await previous;
      const tr = done.get(row.id) ?? translationsSchema.parse(row.translations);
      done.set(row.id, tr);
      const source = localeList.find((loc) => tr[loc].approved && tr[loc].title !== '') ?? localeList.find((loc) => tr[loc].title !== '');
      if (target === source || tr[target].approved) { return done; }
      const sourceTitle = source === undefined ? row.title : tr[source].title;
      const sourceDescription = source === undefined ? '' : tr[source].description;
      try {
        const out = await aiJson(
          `You translate consumer electronics product copy for a premium Georgian retailer into ${languageName[target]}. Translate faithfully; never add facts, specifications, claims or prices that are not in the source. Keep brand names, model numbers and units unchanged. Use natural, professional commercial wording.`,
          `Brand: ${row.brand}\nModel: ${row.model}\nTitle: ${sourceTitle}\nDescription: ${sourceDescription}`,
          'translation', translationJson, translationOut,
        );
        tr[target] = { ...tr[target], title: out.title.trim(), description: out.description.trim(), approved: false };
        counts.translated += 1;
      } catch { counts.failed += 1; }
      return done;
    }, Promise.resolve(new Map<string, Translations>()));
    const updates = await Promise.all([...results.entries()].map(async ([id, tr]) => { const result = await context.supabase.from('products').update({ translations: tr, updated_at: new Date().toISOString() }).eq('id', id); return result; }));
    const failedUpdate = updates.find((u) => u.error !== null);
    if (failedUpdate?.error) { throw new Error(failedUpdate.error.message); }
    const { translated, failed } = counts;
    return { translated, failed };
  });

const factSchema = z.object({ name: z.string(), value: z.string(), quote: z.string(), source_url: z.string() });
const enrichmentOut = z.object({ specs: z.array(factSchema), descriptions: z.object({ ka: z.string(), en: z.string(), ru: z.string() }), image_urls: z.array(z.string()), notes: z.string() });
const enrichmentJson = {
  type: 'object', additionalProperties: false, required: ['specs', 'descriptions', 'image_urls', 'notes'],
  properties: {
    specs: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['name', 'value', 'quote', 'source_url'], properties: { name: { type: 'string' }, value: { type: 'string' }, quote: { type: 'string' }, source_url: { type: 'string' } } } },
    descriptions: { type: 'object', additionalProperties: false, required: ['ka', 'en', 'ru'], properties: { ka: { type: 'string' }, en: { type: 'string' }, ru: { type: 'string' } } },
    image_urls: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
};

// Builds sourced suggestions from supplier rows and their embedded product links. Nothing is applied until approved.
export const enrichProduct = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ productId: z.uuid() }))
  .handler(async ({ data, context }): Promise<{ suggestions: number; pagesRead: number; unverified: number }> => {
    await assertAdmin(context.supabase, context.userId);
    const { aiJson, readSupplierPage } = await import('./ai.server');
    const product = await context.supabase.from('products').select('id,brand,model,title,specs').eq('id', data.productId).single();
    if (product.error !== null) { throw new Error(product.error.message); }
    const offers = await context.supabase.from('supplier_products').select('name,brand,model,category,specs,source_url').eq('master_product_id', data.productId).limit(5);
    if (offers.error !== null) { throw new Error(offers.error.message); }
    const links = [...new Set(offers.data.map((o) => o.source_url).filter((u) => u !== ''))].slice(0, 3);
    const pages = (await Promise.all(links.map((link) => readSupplierPage(link)))).filter((p) => p !== null);
    const supplierText = offers.data.map((o) => `Supplier row: ${o.name} | ${o.brand} ${o.model} | ${o.category} | ${o.specs}`).join('\n');
    if (pages.length === 0 && supplierText.trim() === '') { throw new Error('No supplier data or readable supplier links for this product'); }
    const pageText = pages.map((p) => `SOURCE ${p.url}\n${p.text}\nIMAGES: ${p.images.join(' ')}`).join('\n\n');
    const out = await aiJson(
      'You extract verified product information for a retailer. Use ONLY the supplied supplier rows and source pages. Every specification must include an exact quote copied from a source and that source URL ("supplier-file" for supplier rows). Never guess or infer values. Descriptions: 2-4 factual sentences in Georgian, English and Russian using only verified facts, no marketing claims that are not in the sources. image_urls: only URLs from the IMAGES lists that clearly show this exact product. notes: mention conflicts or doubts.',
      `Product: ${product.data.brand} ${product.data.model} (${product.data.title})\nCurrent specs: ${product.data.specs}\n\n${supplierText}\n\n${pageText}`,
      'enrichment', enrichmentJson, enrichmentOut,
    );
    const sourceTexts = [{ url: 'supplier-file', text: supplierText }, ...pages.map((p) => ({ url: p.url, text: p.text }))];
    const allowedImages = new Set(pages.flatMap((p) => p.images));
    const verified = out.specs.filter((fact) => verifyFact(fact, sourceTexts));
    const unverified = out.specs.length - verified.length;
    const sources = [...links.map((url) => ({ url })), ...(supplierText === '' ? [] : [{ url: 'supplier-file' }])];
    const rows: Array<{ product_id: string; kind: string; locale: string; value: z.infer<typeof enrichmentOut>['specs'] | string; sources: Array<{ url: string; quote?: string }>; needs_review: boolean; created_by: string }> = [];
    if (verified.length > 0) { rows.push({ product_id: data.productId, kind: 'specs', locale: '', value: verified, sources: verified.map((f) => ({ url: f.source_url, quote: f.quote })), needs_review: unverified > 0, created_by: context.userId }); }
    for (const loc of localeList) { const text = out.descriptions[loc].trim(); if (text !== '') { rows.push({ product_id: data.productId, kind: 'description', locale: loc, value: text, sources, needs_review: true, created_by: context.userId }); } }
    for (const image of out.image_urls.filter((u) => allowedImages.has(u)).slice(0, 8)) { rows.push({ product_id: data.productId, kind: 'image', locale: '', value: image, sources: [{ url: pages.find((p) => p.images.includes(image))?.url ?? '' }], needs_review: false, created_by: context.userId }); }
    await context.supabase.from('enrichment_suggestions').delete().eq('product_id', data.productId).eq('status', 'pending');
    if (rows.length > 0) { const insert = await context.supabase.from('enrichment_suggestions').insert(rows); if (insert.error !== null) { throw new Error(insert.error.message); } }
    return { suggestions: rows.length, pagesRead: pages.length, unverified };
  });

// Applies one approved suggestion. Descriptions stay unapproved translations; images are copied into CET storage.
export const approveSuggestion = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.uuid(), approve: z.boolean() }))
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    await assertAdmin(context.supabase, context.userId);
    const s = await context.supabase.from('enrichment_suggestions').select('*').eq('id', data.id).eq('status', 'pending').single();
    if (s.error !== null) { throw new Error('Suggestion not found'); }
    if (data.approve) {
      const productId = s.data.product_id;
      if (s.data.kind === 'specs') {
        const facts = z.array(factSchema).parse(s.data.value);
        const p = await context.supabase.from('products').select('specs').eq('id', productId).single();
        if (p.error !== null) { throw new Error(p.error.message); }
        const added = facts.map((f) => `${f.name}: ${f.value}`).filter((line) => !p.data.specs.includes(line));
        const specs = [p.data.specs.trim(), ...added].filter((x) => x !== '').join('\n');
        const update = await context.supabase.from('products').update({ specs, updated_at: new Date().toISOString() }).eq('id', productId);
        if (update.error !== null) { throw new Error(update.error.message); }
        await context.supabase.from('field_ownership').upsert({ product_id: productId, field: 'specs', owner: 'manual', locked: true, source: 'enrichment', updated_by: context.userId, updated_at: new Date().toISOString() }, { onConflict: 'product_id,field' });
      } else if (s.data.kind === 'description') {
        const loc = z.enum(localeList).parse(s.data.locale);
        const p = await context.supabase.from('products').select('translations,title').eq('id', productId).single();
        if (p.error !== null) { throw new Error(p.error.message); }
        const tr = translationsSchema.parse(p.data.translations);
        tr[loc] = { ...tr[loc], title: tr[loc].title === '' ? p.data.title : tr[loc].title, description: z.string().parse(s.data.value), approved: false };
        const update = await context.supabase.from('products').update({ translations: tr, updated_at: new Date().toISOString() }).eq('id', productId);
        if (update.error !== null) { throw new Error(update.error.message); }
      } else {
        const url = publicSourceUrl(z.string().parse(s.data.value));
        if (url === null) { throw new Error('The image could not be downloaded from the supplier page'); }
        const response = await fetch(url, { redirect: 'error' }).catch(() => null);
        if (response === null || !response.ok) { throw new Error('The image could not be downloaded from the supplier page'); }
        const type = response.headers.get('content-type') ?? '';
        if (!/^image\/(?:jpeg|png|webp)/u.test(type)) { throw new Error('Only JPEG, PNG or WebP images can be uploaded'); }
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength > 10_000_000) { throw new Error('The image is larger than 10 MB'); }
        const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
        const path = `products/${productId}/${crypto.randomUUID()}.${ext}`;
        const up = await context.supabase.storage.from('product-images').upload(path, bytes, { contentType: type });
        if (up.error !== null) { throw new Error(up.error.message); }
        const count = await context.supabase.from('product_images').select('id', { count: 'exact', head: true }).eq('product_id', productId);
        const row = await context.supabase.from('product_images').insert({ product_id: productId, storage_path: path, thumb_path: path, position: count.count ?? 0, source: 'enrichment', source_url: url.href, created_by: context.userId });
        if (row.error !== null) { throw new Error(row.error.message); }
      }
    }
    await context.supabase.from('enrichment_suggestions').update({ status: data.approve ? 'approved' : 'rejected', decided_by: context.userId, decided_at: new Date().toISOString() }).eq('id', data.id);
    return { ok: true };
  });
