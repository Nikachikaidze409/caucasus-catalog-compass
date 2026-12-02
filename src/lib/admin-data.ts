import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';

export const ratesSchema = z.record(z.string(), z.number().positive());
export type Rates = z.infer<typeof ratesSchema>;

export async function loadRates(): Promise<Rates> {
  const { data, error } = await supabase.from('website_settings').select('value').eq('key', 'exchange_rates').maybeSingle();
  if (error !== null) { throw new Error(error.message); }
  return data === null ? { GEL: 1 } : ratesSchema.parse(data.value);
}

const translationSchema = z.object({ title: z.string().default(''), description: z.string().default(''), seo_title: z.string().default(''), seo_description: z.string().default(''), approved: z.boolean().default(false) });
export const translationsSchema = z.object({ ka: translationSchema.default({ title: '', description: '', seo_title: '', seo_description: '', approved: false }), en: translationSchema.default({ title: '', description: '', seo_title: '', seo_description: '', approved: false }), ru: translationSchema.default({ title: '', description: '', seo_title: '', seo_description: '', approved: false }) });
export type Translations = z.infer<typeof translationsSchema>;

export function toCsv(rows: ReadonlyArray<ReadonlyArray<string | number | null>>): string {
  return rows.map((row) => row.map((cell) => { const text = cell === null ? '' : String(cell); return /[",\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text; }).join(',')).join('\n');
}

export function downloadText(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
