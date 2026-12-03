import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { translationsSchema } from './admin-data';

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
    await jobs.reduce<Promise<void>>(async (previous, { row, target }) => {
      await previous;
      const tr = translationsSchema.parse(row.translations);
      const source = localeList.find((locale) => tr[locale].approved && tr[locale].title !== '') ?? localeList.find((locale) => tr[locale].title !== '');
      if (target === source || tr[target].approved) { return; }
      const sourceTitle = source === undefined ? row.title : tr[source].title;
      const sourceDescription = source === undefined ? '' : tr[source].description;
      try {
        const out = await aiJson(
          `You translate consumer electronics product copy for a premium Georgian retailer into ${languageName[target]}. Translate faithfully; never add facts, specifications, claims or prices that are not in the source. Keep brand names, model numbers and units unchanged. Use natural, professional commercial wording.`,
          `Brand: ${row.brand}\nModel: ${row.model}\nTitle: ${sourceTitle}\nDescription: ${sourceDescription}`,
          'translation', translationJson, translationOut,
        );
        const applied = await context.supabase.rpc('apply_ai_translation', { _product: row.id, _locale: target, _title: out.title.trim(), _description: out.description.trim() });
        if (applied.error !== null) { throw new Error(applied.error.message); }
        counts.translated += 1;
      } catch { counts.failed += 1; }
    }, Promise.resolve());
    return counts;
  });

// Builds sourced suggestions from supplier rows and embedded product links. Nothing is applied until approved.
export const enrichProduct = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ productId: z.uuid() }))
  .handler(async ({ data, context }): Promise<{ suggestions: number; pagesRead: number; unverified: number }> => {
    await assertAdmin(context.supabase, context.userId);
    const { generateEnrichment } = await import('./enrichment.server');
    const result = await generateEnrichment(context.supabase, data.productId, context.userId);
    return { suggestions: result.suggestions, pagesRead: result.pagesRead, unverified: result.unverified };
  });

// Non-image approvals and all rejections are one database transaction. Images use the validated acquisition flow below.
export const approveSuggestion = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.uuid(), approve: z.boolean() }))
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    await assertAdmin(context.supabase, context.userId);
    const result = await context.supabase.rpc('decide_enrichment_suggestion', { _suggestion: data.id, _approve: data.approve });
    if (result.error !== null) { throw new Error(result.error.message); }
    return { ok: true };
  });

// Finalizes browser-optimized files after the server validated the approved supplier image and the browser decoded it.
export const completeAcquiredImage = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.uuid(), storagePath: z.string(), thumbPath: z.string(), width: z.number().int().positive(), height: z.number().int().positive() }))
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    await assertAdmin(context.supabase, context.userId);
    const suggestion = await context.supabase.from('enrichment_suggestions').select('product_id,value').eq('id', data.id).eq('kind', 'image').eq('status', 'pending').single();
    if (suggestion.error !== null) { throw new Error('Suggestion not found'); }
    const prefix = `products/${suggestion.data.product_id}/`;
    if (!data.storagePath.startsWith(prefix) || !data.thumbPath.startsWith(prefix)) { throw new Error('Validated image data is required'); }
    const approved = await context.supabase.rpc('approve_enrichment_image', { _suggestion: data.id, _storage_path: data.storagePath, _thumb_path: data.thumbPath, _width: data.width, _height: data.height, _source_url: z.string().parse(suggestion.data.value) });
    if (approved.error !== null) {
      await context.supabase.storage.from('product-images').remove([data.storagePath, data.thumbPath]);
      throw new Error(approved.error.message);
    }
    return { ok: true };
  });
