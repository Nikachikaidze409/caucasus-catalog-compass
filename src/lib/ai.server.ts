import { GatewayError, streamResponse } from '@lovable.dev/ai-gateway';
import type { z } from 'zod';
import type { Json } from '@/integrations/supabase/types';
import { downloadPublicSource } from './source-fetch.server';
import { publicSourceUrl } from './enrichment-safety';

export interface AiUsage { inputTokens: number; outputTokens: number }
export interface AiJsonResult<T> { value: T; usage: AiUsage }

// Streams a structured JSON answer from the default text model and validates it.
export async function aiJsonDetailed<T>(instructions: string, input: string, name: string, jsonSchema: Readonly<Record<string, Json>>, schema: z.ZodType<T>): Promise<AiJsonResult<T>> {
  let text = '';
  let refusal = '';
  let usage: AiUsage = { inputTokens: 0, outputTokens: 0 };
  try {
    const stream = await streamResponse({
      model: 'openai/gpt-6-astra',
      instructions,
      input,
      text: { format: { type: 'json_schema', name, schema: jsonSchema, strict: true } },
    });
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') { text += event.delta; }
      if (event.type === 'response.refusal.delta') { refusal += event.delta; }
      if (event.type === 'response.completed' && event.response.usage !== null && event.response.usage !== undefined) { usage = { inputTokens: event.response.usage.input_tokens, outputTokens: event.response.usage.output_tokens }; }
    }
  } catch (error) {
    if (error instanceof GatewayError) {
      if (error.code === 'payment_required') { throw new Error('AI credits are exhausted. Add credits and try again.', { cause: error }); }
      if (error.code === 'rate_limited') { throw new Error('The AI service is busy. Try again in a minute.', { cause: error }); }
      throw new Error('The AI service could not complete the request.', { cause: error });
    }
    throw error;
  }
  if (refusal !== '') { throw new Error('The AI provider declined this request. Review the source data.'); }
  return { value: schema.parse(JSON.parse(text)), usage };
}

export async function aiJson<T>(instructions: string, input: string, name: string, jsonSchema: Readonly<Record<string, Json>>, schema: z.ZodType<T>): Promise<T> {
  return (await aiJsonDetailed(instructions, input, name, jsonSchema, schema)).value;
}

export interface PageContent { url: string; text: string; images: Array<string> }

// Reads an approved supplier product page: visible text (trimmed) and absolute image URLs.
export async function readSupplierPage(rawUrl: string): Promise<PageContent | null> {
  try {
    const downloaded = await downloadPublicSource(rawUrl, 'text/html,application/xhtml+xml', 600_000);
    if (!['text/html', 'application/xhtml+xml'].includes(downloaded.contentType)) { return null; }
    const url = new URL(downloaded.url);
    const html = new TextDecoder().decode(downloaded.bytes);
    const images = new Set<string>();
    for (const match of html.matchAll(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/giu)) { const src = match[1]; if (src !== undefined) { images.add(new URL(src, url).href); } }
    for (const match of html.matchAll(/<img[^>]+(?:data-src|src)=["']([^"']+\.(?:jpe?g|png|webp)(?:\?[^"']*)?)["']/giu)) { const src = match[1]; if (src !== undefined && images.size < 24) { images.add(new URL(src, url).href); } }
    const text = html.replaceAll(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/giu, ' ').replaceAll(/<[^>]+>/gu, ' ').replaceAll('&nbsp;', ' ').replaceAll('&amp;', '&').replaceAll(/\s+/gu, ' ').trim().slice(0, 18_000);
    return { url: url.href, text, images: [...images].filter((src) => publicSourceUrl(src) !== null) };
  } catch { return null; }
}
