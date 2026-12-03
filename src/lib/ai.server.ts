import { GatewayError, streamResponse } from '@lovable.dev/ai-gateway';
import type { z } from 'zod';
import type { Json } from '@/integrations/supabase/types';

// Streams a structured JSON answer from the default text model and validates it.
export async function aiJson<T>(instructions: string, input: string, name: string, jsonSchema: Readonly<Record<string, Json>>, schema: z.ZodType<T>): Promise<T> {
  let text = '';
  try {
    const stream = await streamResponse({
      model: 'openai/gpt-6-astra',
      instructions,
      input,
      text: { format: { type: 'json_schema', name, schema: jsonSchema, strict: true } },
    });
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') { text += event.delta; }
    }
  } catch (error) {
    if (error instanceof GatewayError) {
      if (error.code === 'payment_required') { throw new Error('AI credits are exhausted. Add credits and try again.', { cause: error }); }
      if (error.code === 'rate_limited') { throw new Error('The AI service is busy. Try again in a minute.', { cause: error }); }
      throw new Error('The AI service could not complete the request.', { cause: error });
    }
    throw error;
  }
  return schema.parse(JSON.parse(text));
}

const blockedHost = /^(?:localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[?::1\]?|172\.(?:1[6-9]|2\d|3[01])\.)/u;

export interface PageContent { url: string; text: string; images: Array<string> }

// Reads an approved supplier product page: visible text (trimmed) and absolute image URLs.
export async function readSupplierPage(rawUrl: string): Promise<PageContent | null> {
  let url: URL;
  try { url = new URL(rawUrl); } catch { return null; }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || blockedHost.test(url.hostname)) { return null; }
  const response = await fetch(url, { headers: { 'user-agent': 'CET-catalog-enrichment/1.0', accept: 'text/html' }, redirect: 'follow' }).catch(() => null);
  if (response === null || !response.ok || !(response.headers.get('content-type') ?? '').includes('html')) { return null; }
  const html = (await response.text()).slice(0, 600_000);
  const images = new Set<string>();
  for (const match of html.matchAll(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/giu)) { const src = match[1]; if (src !== undefined) { images.add(new URL(src, url).href); } }
  for (const match of html.matchAll(/<img[^>]+(?:data-src|src)=["']([^"']+\.(?:jpe?g|png|webp)(?:\?[^"']*)?)["']/giu)) { const src = match[1]; if (src !== undefined && images.size < 24) { images.add(new URL(src, url).href); } }
  const text = html.replaceAll(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/giu, ' ').replaceAll(/<[^>]+>/gu, ' ').replaceAll('&nbsp;', ' ').replaceAll('&amp;', '&').replaceAll(/\s+/gu, ' ').trim().slice(0, 18_000);
  return { url: url.href, text, images: [...images] };
}
