import { GatewayError } from '@lovable.dev/ai-gateway';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/integrations/supabase/types';
import { aiJsonDetailed } from './ai.server';
import { generateEnrichment } from './enrichment.server';

const locales = ['ka', 'en', 'ru'] as const;
const languageName = { ka: 'Georgian', en: 'English', ru: 'Russian' } as const;
const translationOut = z.object({ title: z.string(), description: z.string() });
const translationJson = { type: 'object', additionalProperties: false, required: ['title', 'description'], properties: { title: { type: 'string' }, description: { type: 'string' } } };
const translationState = z.object({ title: z.string().default(''), description: z.string().default(''), approved: z.boolean().default(false) });
const translations = z.object({ ka: translationState.default({ title: '', description: '', approved: false }), en: translationState.default({ title: '', description: '', approved: false }), ru: translationState.default({ title: '', description: '', approved: false }) });
const claimSchema = z.object({ claimed: z.boolean(), reason: z.string().optional(), job: z.object({ id: z.uuid(), kind: z.enum(['translation', 'enrichment']), target_locales: z.array(z.enum(locales)), created_by: z.uuid() }).optional(), items: z.array(z.object({ id: z.uuid(), product_id: z.uuid(), attempts: z.number() })).optional() });

export interface AiBatchResult { claimed: boolean; jobId?: string; processed?: number; failed?: boolean }

function gatewayError(error: unknown): GatewayError | null {
  if (error instanceof GatewayError) { return error; }
  if (error instanceof Error && error.cause instanceof GatewayError) { return error.cause; }
  return null;
}

export async function processAiJobBatch(supabase: SupabaseClient<Database>): Promise<AiBatchResult> {
  const worker = crypto.randomUUID();
  const claimed = await supabase.rpc('claim_ai_job_batch', { _worker: worker, _limit: 1 });
  if (claimed.error !== null) { throw new Error(claimed.error.message); }
  const claim = claimSchema.parse(claimed.data);
  if (!claim.claimed) { return { claimed: false }; }
  if (claim.job === undefined) { throw new Error('The AI worker claim was invalid'); }
  const item = claim.items?.[0];
  if (item === undefined) { return { claimed: true, jobId: claim.job.id, processed: 0 }; }
  try {
    if (claim.job.kind === 'translation') {
      const product = await supabase.from('products').select('id,brand,model,title,translations').eq('id', item.product_id).single();
      if (product.error !== null) { throw new Error(product.error.message); }
      const current = translations.parse(product.data.translations);
      const source = locales.find((locale) => current[locale].approved && current[locale].title !== '') ?? locales.find((locale) => current[locale].title !== '');
      const sourceTitle = source === undefined ? product.data.title : current[source].title;
      const sourceDescription = source === undefined ? '' : current[source].description;
      let translated = 0;
      let skipped = 0;
      for (const target of claim.job.target_locales) {
        if (target === source || current[target].approved) { skipped += 1; continue; }
        const output = await aiJsonDetailed(
          `You translate consumer electronics product copy for a premium Georgian retailer into ${languageName[target]}. Translate faithfully; never add facts, specifications, claims or prices that are not in the source. Keep brand names, model numbers and units unchanged. Use natural, professional commercial wording.`,
          `Brand: ${product.data.brand}\nModel: ${product.data.model}\nTitle: ${sourceTitle}\nDescription: ${sourceDescription}`,
          'translation', translationJson, translationOut,
        );
        const recorded = await supabase.rpc('record_ai_translation', { _item: item.id, _worker: worker, _locale: target, _title: output.value.title.trim(), _description: output.value.description.trim(), _input_tokens: output.usage.inputTokens, _output_tokens: output.usage.outputTokens });
        if (recorded.error !== null) { throw new Error(recorded.error.message); }
        translated += 1;
        if (z.object({ cancel_requested: z.boolean() }).parse(recorded.data).cancel_requested) { break; }
      }
      const completed = await supabase.rpc('complete_ai_job_item', { _item: item.id, _worker: worker, _result: { translated, skipped } });
      if (completed.error !== null) { throw new Error(completed.error.message); }
    } else {
      const generated = await generateEnrichment(supabase, item.product_id, claim.job.created_by, claim.job.id);
      const result: Json = { suggestions: generated.suggestions, suggestionIds: generated.suggestionIds, pagesRead: generated.pagesRead, unverified: generated.unverified };
      const completed = await supabase.rpc('complete_ai_enrichment_item', { _item: item.id, _worker: worker, _result: result, _input_tokens: generated.usage.inputTokens, _output_tokens: generated.usage.outputTokens });
      if (completed.error !== null) { throw new Error(completed.error.message); }
    }
    return { claimed: true, jobId: claim.job.id, processed: 1 };
  } catch (error) {
    const gateway = gatewayError(error);
    const message = error instanceof Error ? error.message : 'The AI job item failed';
    await supabase.rpc('fail_ai_job_item', { _item: item.id, _worker: worker, _error: message });
    const rateLimited = gateway?.code === 'rate_limited';
    await supabase.rpc('pause_ai_job', { _job: claim.job.id, _worker: worker, _reason: message, _resume_at: rateLimited ? new Date(Date.now() + 5 * 60_000).toISOString() : null });
    return { claimed: true, jobId: claim.job.id, processed: 0, failed: true };
  }
}
