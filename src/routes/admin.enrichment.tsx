import { Button } from '@/components/ui/button';
import { Link, createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { PageHeader, Panel, buttonClass, ghostButtonClass, inputClass } from '@/components/admin/admin-shell';
import { approveSuggestion, completeAcquiredImage, enrichProduct } from '@/lib/admin-ai.functions';
import { AiJobManager } from '@/components/admin/ai-jobs';
import { resizeImage } from '@/lib/image-resize';

export const Route = createFileRoute('/admin/enrichment')({ head: () => ({ meta: [{ title: 'CET — Product enrichment' }, { name: 'description', content: 'Review sourced product enrichment suggestions for CET.' }, { property: 'og:title', content: 'CET — Product enrichment' }, { property: 'og:description', content: 'Review sourced product enrichment suggestions for CET.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }), component: Enrichment });

const factSchema = z.array(z.object({ name: z.string(), value: z.string(), quote: z.string(), source_url: z.string() }));
const sourcesSchema = z.array(z.object({ url: z.string(), quote: z.string().optional() }));
const seoSchema = z.object({ seo_title: z.string(), seo_description: z.string() });
const categorySchema = z.object({ path: z.string(), reason: z.string() });

function Enrichment(): React.ReactNode {
  const { t, num, errorMessage, dateTime } = useAdminI18n();
  const client = useQueryClient();
  const enrich = useServerFn(enrichProduct);
  const decide = useServerFn(approveSuggestion);
  const completeImage = useServerFn(completeAcquiredImage);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const candidates = useQuery({ queryKey: ['admin', 'enrich-candidates', q], queryFn: async () => {
    let query = supabase.from('products').select('id,brand,model,title,image_url,specs').order('updated_at', { ascending: false }).limit(20);
    if (q.trim() !== '') { const term = q.trim().replaceAll(/[%,()]/gu, ' '); query = query.or(`title.ilike.%${term}%,brand.ilike.%${term}%,model.ilike.%${term}%`); }
    const { data, error } = await query;
    if (error !== null) { throw new Error(error.message); }
    return data;
  } });
  const pending = useQuery({ queryKey: ['admin', 'enrich-pending'], queryFn: async () => {
    const { data, error } = await supabase.from('enrichment_suggestions').select('id,product_id,kind,locale,value,sources,needs_review,created_at,products(brand,model)').eq('status', 'pending').order('created_at', { ascending: false }).limit(100);
    if (error !== null) { throw new Error(error.message); }
    return data;
  } });
  const refresh = async (): Promise<void> => { await client.invalidateQueries({ queryKey: ['admin'] }); };
  const run = useMutation({ mutationFn: (productId: string) => enrich({ data: { productId } }), onSettled: refresh });
  const choose = useMutation({ mutationFn: async (input: Readonly<{ id: string; approve: boolean; kind: string; productId: string }>) => {
    if (!input.approve || input.kind !== 'image') { await decide({ data: { id: input.id, approve: input.approve } }); return; }
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;
    if (token === undefined) { throw new Error(t('Administrator access required')); }
    const response = await fetch('/api/public/images/acquire', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ id: input.id }) });
    if (!response.ok) { throw new Error(await response.text()); }
    const blob = await response.blob();
    const file = new File([blob], 'approved-supplier-image', { type: blob.type });
    const full = await resizeImage(file, 1600);
    const thumb = await resizeImage(file, 480, 0.8);
    const base = `products/${input.productId}/${crypto.randomUUID()}`;
    const first = await supabase.storage.from('product-images').upload(`${base}.webp`, full.blob, { contentType: 'image/webp' });
    if (first.error !== null) { throw new Error(first.error.message); }
    const second = await supabase.storage.from('product-images').upload(`${base}-thumb.webp`, thumb.blob, { contentType: 'image/webp' });
    if (second.error !== null) { await supabase.storage.from('product-images').remove([`${base}.webp`]); throw new Error(second.error.message); }
    await completeImage({ data: { id: input.id, storagePath: `${base}.webp`, thumbPath: `${base}-thumb.webp`, width: full.width, height: full.height } });
  }, onSettled: refresh });
  const failure = run.error ?? choose.error;
  return (
    <>
      <PageHeader title={t('AI enrichment')} description={t('Suggestions are built only from supplier file data and the supplier product links embedded in imports. Every item shows its source and needs your approval.')} />
      {failure === null ? null : <p role="alert" className="mb-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{errorMessage(failure)}</p>}
      {run.data === undefined ? null : <p className="mb-3 rounded-md bg-accent p-3 text-sm text-primary">{t('{n} suggestions from {pages} supplier pages; {unverified} unverifiable facts were discarded.', { n: num(run.data.suggestions), pages: num(run.data.pagesRead), unverified: num(run.data.unverified) })}</p>}
      <AiJobManager kind="enrichment" selectedIds={[...selected]} locales={[]} onStarted={() => { setSelected(new Set()); }} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel>
          <h2 className="font-semibold">{t('Products')}</h2>
          <input className={`${inputClass} mt-2`} aria-label={t('Search')} placeholder={t('Search title, brand or model…')} value={q} onChange={(e) => { setQ(e.target.value); }} />
          <ul className="mt-3 divide-y divide-border">
            {candidates.data?.map((p) => (
              <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
                <div className="flex min-w-0 items-start gap-2"><input type="checkbox" aria-label={t('Select product for bulk AI')} checked={selected.has(p.id)} onChange={() => { const next = new Set(selected); if (next.has(p.id)) { next.delete(p.id); } else if (next.size < 50) { next.add(p.id); } setSelected(next); }} /><div className="min-w-0"><Link to="/admin/products/$productId" params={{ productId: p.id }} className="block truncate text-sm font-medium hover:underline">{p.brand} {p.model}</Link><p className="truncate text-xs text-muted-foreground">{p.image_url === '' ? t('Missing images') : ''}{p.specs === '' ? ` · ${t('No specifications')}` : ''}</p></div></div>
                <Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={run.isPending} onClick={() => { run.mutate(p.id); }}>{run.isPending && run.variables === p.id ? t('Analysing…') : t('Enrich')}</Button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <h2 className="font-semibold">{t('Pending suggestions')}</h2>
          <ul className="mt-3 grid gap-3">
            {pending.data?.map((s) => { const sources = sourcesSchema.safeParse(s.sources); const facts = factSchema.safeParse(s.value); const text = z.string().safeParse(s.value); const seo = seoSchema.safeParse(s.value); const category = categorySchema.safeParse(s.value); return (
              <li key={s.id} className="rounded-md border border-border p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><p className="min-w-0 truncate text-sm font-semibold">{s.products.brand} {s.products.model} · {s.kind === 'specs' ? t('Specifications') : s.kind === 'image' ? t('Image') : s.kind === 'category' ? t('Category') : s.kind === 'seo' ? `SEO (${s.locale.toUpperCase()})` : `${t('Description')} (${s.locale.toUpperCase()})`}</p><span className="text-[11px] text-muted-foreground">{dateTime(s.created_at)}</span></div>
                {s.needs_review ? <p className="mt-1 text-xs font-medium text-promotion-foreground">{t('Needs careful review')}</p> : null}
                {s.kind === 'specs' && facts.success ? <ul className="mt-2 grid gap-1 text-xs">{facts.data.map((f) => <li key={`${f.name}-${f.value}`}><span className="font-medium">{f.name}:</span> {f.value} <span className="text-muted-foreground">— “{f.quote}”</span></li>)}</ul> : null}
                {s.kind === 'description' && text.success ? <p className="mt-2 text-sm" lang={s.locale}>{text.data}</p> : null}
                {s.kind === 'seo' && seo.success ? <div className="mt-2 text-sm" lang={s.locale}><p className="font-medium">{seo.data.seo_title}</p><p>{seo.data.seo_description}</p></div> : null}
                {s.kind === 'category' && category.success ? <div className="mt-2 text-sm"><p className="font-medium">{category.data.path}</p><p className="text-muted-foreground">{category.data.reason}</p></div> : null}
                {s.kind === 'image' && text.success ? <img src={text.data} alt={`${s.products.brand} ${s.products.model}`} loading="lazy" className="mt-2 h-32 rounded bg-muted/50 object-contain" referrerPolicy="no-referrer" /> : null}
                {sources.success ? <p className="mt-2 break-all text-[11px] text-muted-foreground">{t('Sources')}: {[...new Set(sources.data.map((x) => (x.url === 'supplier-file' ? t('Supplier file') : x.url)))].join(' · ')}</p> : null}
                <div className="mt-2 flex gap-2"><Button type="button" className={`${buttonClass} h-auto min-h-9 max-w-full whitespace-normal py-2`} disabled={choose.isPending} onClick={() => { choose.mutate({ id: s.id, approve: true, kind: s.kind, productId: s.product_id }); }}>{t('Approve')}</Button><Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={choose.isPending} onClick={() => { choose.mutate({ id: s.id, approve: false, kind: s.kind, productId: s.product_id }); }}>{t('Reject')}</Button></div>
              </li>
            ); })}
            {pending.data?.length === 0 ? <li className="text-sm text-muted-foreground">{t('No pending suggestions.')}</li> : null}
          </ul>
          <p className="mt-3 text-[11px] text-muted-foreground">{t('Approved specifications are added to the product and locked against imports. Approved descriptions are saved as unapproved translations for final review. Approved images are copied into CET storage.')}</p>
        </Panel>
      </div>
    </>
  );
}
