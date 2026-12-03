import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { estimateAiUsage } from './ai-usage';
import type { AiEstimate } from './ai-usage';

const locales = ['ka', 'en', 'ru'] as const;
const jobInput = z.object({ kind: z.enum(['translation', 'enrichment']), ids: z.array(z.uuid()).min(1).max(50), locales: z.array(z.enum(locales)).max(3) });
type JobInput = z.infer<typeof jobInput>;

async function assertAdmin(supabase: Readonly<{ rpc: (fn: 'has_role', args: { _user_id: string; _role: 'admin' }) => PromiseLike<{ data: boolean | null }> }>, userId: string): Promise<void> {
  const { data } = await supabase.rpc('has_role', { _user_id: userId, _role: 'admin' });
  if (data !== true) { throw new Error('Administrator permission required'); }
}

async function calculateEstimate(supabase: SupabaseClient<Database>, input: Readonly<JobInput>): Promise<AiEstimate> {
  const products = await supabase.from('products').select('id,title,brand,model,specs,translations').in('id', input.ids);
  if (products.error !== null) { throw new Error(products.error.message); }
  if (products.data.length !== input.ids.length) { throw new Error('The selected products are invalid or duplicated'); }
  let characters = products.data.reduce((sum, product) => sum + JSON.stringify(product).length, 0);
  if (input.kind === 'enrichment') {
    const offers = await supabase.from('supplier_products').select('master_product_id,name,brand,model,category,specs,source_url').in('master_product_id', input.ids);
    if (offers.error !== null) { throw new Error(offers.error.message); }
    characters += offers.data.reduce((sum, offer) => sum + JSON.stringify(offer).length, 0);
    for (const id of input.ids) {
      const links = new Set(offers.data.filter((offer) => offer.master_product_id === id && offer.source_url !== '').map((offer) => offer.source_url));
      characters += Math.min(3, links.size) * 18_000 + 10_000;
    }
  }
  return estimateAiUsage(characters, input.ids.length, input.kind === 'translation' ? Math.max(1, input.locales.length) : 1);
}

export const estimateAiJob = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth]).validator(jobInput)
  .handler(async ({ data, context }): Promise<AiEstimate> => {
    await assertAdmin(context.supabase, context.userId);
    return calculateEstimate(context.supabase, data);
  });

export const createApprovedAiJob = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth]).validator(jobInput)
  .handler(async ({ data, context }): Promise<{ id: string; products: number; estimate: AiEstimate; started: boolean }> => {
    await assertAdmin(context.supabase, context.userId);
    if (data.kind === 'translation' && data.locales.length === 0) { throw new Error('Choose at least one translation language'); }
    const estimate = await calculateEstimate(context.supabase, data);
    const created = await context.supabase.rpc('create_ai_job', { _kind: data.kind, _product_ids: data.ids, _target_locales: data.kind === 'translation' ? data.locales : [], _estimated_input: estimate.inputTokens, _estimated_output: estimate.outputTokens, _estimated_credits: estimate.credits });
    if (created.error !== null) { throw new Error(created.error.message); }
    const job = z.object({ id: z.uuid(), products: z.number() }).parse(created.data);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { processAiJobBatch } = await import('./ai-jobs.server');
    const started = await processAiJobBatch(supabaseAdmin);
    return { ...job, estimate, started: started.claimed };
  });
