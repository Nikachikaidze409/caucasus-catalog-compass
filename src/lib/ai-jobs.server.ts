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

type Client = SupabaseClient<Database>;
interface Claimed { itemId: string; productId: string; worker: string; jobId: string; createdBy: string; locales: ReadonlyArray<(typeof locales)[number]> }

async function translateItem(supabase: Client, c: Readonly<Claimed>): Promise<Json> {
  const product = await supabase.from('products').select('id,brand,model,title,translations').eq('id', c.productId).single();
  if (product.error !== null) { throw new Error(product.error.message); }
  const current = translations.parse(product.data.translations);
  const source = locales.find((locale) => current[locale].approved && current[locale].title !== '') ?? locales.find((locale) => current[locale].title !== '');
  const sourceTitle = source === undefined ? product.data.title : current[source].title;
  const sourceDescription = source === undefined ? '' : current[source].description;
  const counts = { translated: 0, skipped: 0, stopped: false };
  await c.locales.reduce<Promise<void>>(async (previous, target) => {
    await previous;
    if (counts.stopped) { return; }
    if (target === source || current[target].approved) { counts.skipped += 1; return; }
    const output = await aiJsonDetailed(
      `You translate consumer electronics product copy for a premium Georgian retailer into ${languageName[target]}. Translate faithfully; never add facts, specifications, claims or prices that are not in the source. Keep brand names, model numbers and units unchanged. Use natural, professional commercial wording.`,
      `Brand: ${product.data.brand}\nModel: ${product.data.model}\nTitle: ${sourceTitle}\nDescription: ${sourceDescription}`,
      'translation', translationJson, translationOut,
    );
    const recorded = await supabase.rpc('record_ai_translation', { _item: c.itemId, _worker: c.worker, _locale: target, _title: output.value.title.trim(), _description: output.value.description.trim(), _input_tokens: output.usage.inputTokens, _output_tokens: output.usage.outputTokens });
    if (recorded.error !== null) { throw new Error(recorded.error.message); }
    counts.translated += 1;
    counts.stopped = z.object({ cancel_requested: z.boolean() }).parse(recorded.data).cancel_requested;
  }, Promise.resolve());
  const completed = await supabase.rpc('complete_ai_job_item', { _item: c.itemId, _worker: c.worker, _result: { translated: counts.translated, skipped: counts.skipped } });
  if (completed.error !== null) { throw new Error(completed.error.message); }
  return completed.data;
}

async function enrichItem(supabase: Client, c: Readonly<Claimed>): Promise<Json> {
  const generated = await generateEnrichment(supabase, c.productId, c.createdBy, c.jobId);
  const result: Json = { suggestions: generated.suggestions, suggestionIds: generated.suggestionIds, pagesRead: generated.pagesRead, unverified: generated.unverified };
  const completed = await supabase.rpc('complete_ai_enrichment_item', { _item: c.itemId, _worker: c.worker, _result: result, _input_tokens: generated.usage.inputTokens, _output_tokens: generated.usage.outputTokens });
  if (completed.error !== null) { throw new Error(completed.error.message); }
  return completed.data;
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
  const claimedItem: Claimed = { itemId: item.id, productId: item.product_id, worker, jobId: claim.job.id, createdBy: claim.job.created_by, locales: claim.job.target_locales };
  try {
    await (claim.job.kind === 'translation' ? translateItem(supabase, claimedItem) : enrichItem(supabase, claimedItem));
    return { claimed: true, jobId: claim.job.id, processed: 1 };
  } catch (error) {
    const cause = error instanceof Error ? error.cause : null;
    const rateLimited = (error instanceof GatewayError && error.code === 'rate_limited') || (cause instanceof GatewayError && cause.code === 'rate_limited');
    const message = error instanceof Error ? error.message : 'The AI job item failed';
    await supabase.rpc('fail_ai_job_item', { _item: item.id, _worker: worker, _error: message });
    const pause = { _job: claim.job.id, _worker: worker, _reason: message };
    await supabase.rpc('pause_ai_job', rateLimited ? { ...pause, _resume_at: new Date(Date.now() + 5 * 60_000).toISOString() } : pause);
    return { claimed: true, jobId: claim.job.id, processed: 0, failed: true };
  }
}
