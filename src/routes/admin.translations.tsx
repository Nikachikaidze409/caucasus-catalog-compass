import { Button } from '@/components/ui/button';
import { Link, createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { PageHeader, Panel, buttonClass, ghostButtonClass, inputClass } from '@/components/admin/admin-shell';
import { translationsSchema } from '@/lib/admin-data';
import type { Translations } from '@/lib/admin-data';
import type { AdminKey } from '@/lib/admin-i18n';
import { translateProducts } from '@/lib/admin-ai.functions';
import { AiJobManager } from '@/components/admin/ai-jobs';

export const Route = createFileRoute('/admin/translations')({ head: () => ({ meta: [{ title: 'CET — Translations' }, { name: 'description', content: 'Review Georgian, English and Russian CET product translations.' }, { property: 'og:title', content: 'CET — Translations' }, { property: 'og:description', content: 'Review Georgian, English and Russian CET product translations.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }), component: TranslationWorkspace });

const locales = ['ka', 'en', 'ru'] as const;
type Loc = (typeof locales)[number];
const localeNames: Readonly<Record<Loc, AdminKey>> = { ka: 'Georgian', en: 'English', ru: 'Russian' };
const filters = ['all', 'missing', 'unapproved'] as const;
const pageSize = 25;

function TranslationWorkspace(): React.ReactNode {
  const { t, num, errorMessage } = useAdminI18n();
  const client = useQueryClient();
  const translate = useServerFn(translateProducts);
  const [filter, setFilter] = useState<(typeof filters)[number]>('missing');
  const [lang, setLang] = useState<Loc>('en');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const key = ['admin', 'translations', filter, lang, q, page];
  const rows = useQuery({ queryKey: key, queryFn: async () => {
    let query = supabase.from('products').select('id,title,brand,model,translations,updated_at', { count: 'exact' }).order('updated_at', { ascending: false }).range(page * pageSize, page * pageSize + pageSize - 1);
    if (q.trim() !== '') { const term = q.trim().replaceAll(/[%,()]/gu, ' '); query = query.or(`title.ilike.%${term}%,brand.ilike.%${term}%,model.ilike.%${term}%`); }
    if (filter === 'missing') { query = query.or(`translations->${lang}->>title.is.null,translations->${lang}->>title.eq.`); }
    if (filter === 'unapproved') { query = query.or(`translations->${lang}->>approved.is.null,translations->${lang}->>approved.eq.false`); }
    const { data, error, count } = await query;
    if (error !== null) { throw new Error(error.message); }
    return { rows: data.map((row) => ({ id: row.id, title: row.title, brand: row.brand, model: row.model, updated_at: row.updated_at, tr: translationsSchema.parse(row.translations) })), total: count ?? 0 };
  } });
  const refresh = async (): Promise<void> => { await client.invalidateQueries({ queryKey: ['admin'] }); };
  const saveCell = useMutation({ mutationFn: async ({ id, tr, version }: Readonly<{ id: string; tr: Translations; version: string }>) => {
    const { error } = await supabase.rpc('save_product_translations', { _product: id, _expected_updated_at: version, _translations: tr, _lock: true });
    if (error !== null) { throw new Error(error.message); }
  }, onSettled: refresh });
  const aiTranslate = useMutation({ mutationFn: () => translate({ data: { ids: [...selected].slice(0, 20), locales: [lang] } }), onSuccess: async () => { setSelected(new Set()); await refresh(); } });
  const approve = useMutation({ mutationFn: async (approved: boolean) => {
    const targets = (rows.data?.rows ?? []).filter((row) => selected.has(row.id) && row.tr[lang].title.trim() !== '');
    const results = await Promise.all(targets.map(async (row) => { const result = await supabase.rpc('save_product_translations', { _product: row.id, _expected_updated_at: row.updated_at, _translations: { ...row.tr, [lang]: { ...row.tr[lang], approved } }, _lock: true }); return result; }));
    const failed = results.find((result) => result.error !== null);
    if (failed?.error) { throw new Error(failed.error.message); }
  }, onSuccess: async () => { setSelected(new Set()); await refresh(); } });
  const list = rows.data?.rows ?? [];
  const total = rows.data?.total ?? 0;
  const failure = saveCell.error ?? aiTranslate.error ?? approve.error ?? rows.error;
  const toggle = (id: string): void => { const next = new Set(selected); if (next.has(id)) { next.delete(id); } else if (next.size < 20) { next.add(id); } setSelected(next); };
  const edit = (row: (typeof list)[number], loc: Loc, patch: Partial<Translations[Loc]>): void => {
    const current = row.tr[loc];
    const changedText = (patch.title !== undefined && patch.title !== current.title) || (patch.description !== undefined && patch.description !== current.description);
    const nextLoc = { ...current, ...patch, approved: changedText ? false : (patch.approved ?? current.approved) };
    if (JSON.stringify(current) === JSON.stringify(nextLoc)) { return; }
    saveCell.mutate({ id: row.id, tr: { ...row.tr, [loc]: nextLoc }, version: row.updated_at });
  };
  return (
    <>
      <PageHeader title={t('Translation management')} description={t('Georgian, English and Russian side by side. AI translations are saved unapproved; only approved languages reach customers after publishing.')} />
      {failure === null ? null : <p role="alert" className="mb-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{errorMessage(failure)}</p>}
      {aiTranslate.data === undefined ? null : <p className="mb-3 rounded-md bg-accent p-3 text-sm text-primary">{t('{n} translations created; {failed} failed.', { n: num(aiTranslate.data.translated), failed: num(aiTranslate.data.failed) })}</p>}
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-medium">{t('Search')}<input className={inputClass} value={q} placeholder={t('Search title, brand or model…')} onChange={(e) => { setQ(e.target.value); setPage(0); }} /></label>
          <label className="text-xs font-medium">{t('Show')}<select className={inputClass} value={filter} onChange={(e) => { setFilter(z.enum(filters).parse(e.target.value)); setPage(0); }}><option value="all">{t('All products')}</option><option value="missing">{t('Missing translation')}</option><option value="unapproved">{t('Not approved')}</option></select></label>
          <label className="text-xs font-medium">{t('Language')}<select className={inputClass} value={lang} onChange={(e) => { setLang(z.enum(locales).parse(e.target.value)); setPage(0); }}>{locales.map((l) => <option key={l} value={l}>{t(localeNames[l])}</option>)}</select></label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" className={`${buttonClass} h-auto min-h-9 max-w-full whitespace-normal py-2`} disabled={selected.size === 0 || aiTranslate.isPending} onClick={() => { aiTranslate.mutate(); }}>{aiTranslate.isPending ? t('Translating…') : t('AI-translate selected into {language} ({n})', { language: t(localeNames[lang]), n: selected.size })}</Button>
          <Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={selected.size === 0 || approve.isPending} onClick={() => { approve.mutate(true); }}>{t('Approve {language} for selected', { language: t(localeNames[lang]) })}</Button>
          <Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={selected.size === 0 || approve.isPending} onClick={() => { approve.mutate(false); }}>{t('Withdraw approval')}</Button>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">{t('Up to 20 products per AI run. Brand names, models and specifications are kept unchanged; review every AI text before approving.')}</p>
      </Panel>
      <div className="my-4"><AiJobManager kind="translation" selectedIds={[...selected]} locales={[lang]} onStarted={() => { setSelected(new Set()); }} /></div>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground"><tr><th className="p-3"><span className="sr-only">{t('Select row')}</span></th><th className="p-3">{t('Product')}</th>{locales.map((l) => <th key={l} className="p-3">{t(localeNames[l])}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">
            {list.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="p-3"><input type="checkbox" aria-label={t('Select row')} checked={selected.has(row.id)} onChange={() => { toggle(row.id); }} /></td>
                <td className="p-3"><Link to="/admin/products/$productId" params={{ productId: row.id }} className="font-medium hover:underline">{row.brand} {row.model}</Link><p className="text-xs text-muted-foreground">{row.title}</p></td>
                {locales.map((l) => (
                  <td key={l} className="p-3">
                    <input aria-label={`${t('Title')} · ${t(localeNames[l])}`} lang={l} className={inputClass} defaultValue={row.tr[l].title} onBlur={(e) => { edit(row, l, { title: e.target.value.trim() }); }} />
                    <textarea aria-label={`${t('Description')} · ${t(localeNames[l])}`} lang={l} rows={2} className="mt-1 w-full rounded-md border border-input px-2 py-1 text-xs" defaultValue={row.tr[l].description} onBlur={(e) => { edit(row, l, { description: e.target.value.trim() }); }} />
                    <label className="mt-1 flex items-center gap-1 text-xs"><input type="checkbox" checked={row.tr[l].approved} disabled={row.tr[l].title === ''} onChange={(e) => { edit(row, l, { approved: e.target.checked }); }} />{t('Approved')}</label>
                  </td>
                ))}
              </tr>
            ))}
            {list.length === 0 && !rows.isPending ? <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">{t('No products match these filters.')}</td></tr> : null}
          </tbody>
        </table>
      </Panel>
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>{t('{from}–{to} of {total}', { from: total === 0 ? 0 : page * pageSize + 1, to: Math.min(total, (page + 1) * pageSize), total: num(total) })}</span>
        <div className="flex gap-2"><Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={page === 0} onClick={() => { setPage(page - 1); }}>{t('Previous')}</Button><Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={(page + 1) * pageSize >= total} onClick={() => { setPage(page + 1); }}>{t('Next')}</Button></div>
      </div>
    </>
  );
}
