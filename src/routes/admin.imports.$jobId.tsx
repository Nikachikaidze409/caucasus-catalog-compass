import { Link, createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import type { AdminKey } from '@/lib/admin-i18n';
import { PageHeader, Panel, buttonClass, ghostButtonClass, inputClass } from '@/components/admin/admin-shell';
import { normalizedSchema } from '@/lib/import-parser';

export const Route = createFileRoute('/admin/imports/$jobId')({ component: Review });

const classes = ['all', 'new', 'changed', 'unchanged', 'duplicate', 'uncertain', 'invalid', 'missing'] as const;
const classLabel = new Map<string, AdminKey>(Object.entries({ new: 'New product', changed: 'Existing — changed', unchanged: 'Existing — unchanged', duplicate: 'Possible duplicate', uncertain: 'Uncertain match', invalid: 'Invalid or incomplete', missing: 'Missing from latest file' }));
const classTone = new Map<string, string>(Object.entries({ new: 'bg-emerald-50 border-l-emerald-500', changed: 'bg-amber-50 border-l-amber-500', unchanged: 'bg-slate-50 border-l-slate-300', duplicate: 'bg-red-50 border-l-red-500', uncertain: 'bg-sky-50 border-l-sky-500', invalid: 'bg-red-50 border-l-red-500', missing: 'bg-slate-100 border-l-slate-400' }));
const existingSchema = z.object({ name: z.string(), stock: z.string(), category: z.string(), purchase_price: z.number().nullable(), promo_price: z.number().nullable() }).partial().nullable();
const errorsSchema = z.array(z.string());
const PAGE = 50;
const proposedSchema = normalizedSchema.partial();
type Proposed = z.output<typeof proposedSchema>;

type Format = (value: number, digits?: number) => string;
function money(value: number | null | undefined, num: Format): string { return value === null || value === undefined ? '—' : num(value); }
function diff(before: number | null | undefined, after: number | null, num: Format): string {
  if (before === null || before === undefined || after === null || before === after) { return ''; }
  const delta = after - before;
  return `${delta > 0 ? '+' : ''}${money(delta, num)} (${before === 0 ? '∞' : `${num((delta / before) * 100, 1)}%`})`;
}

function Review(): React.ReactNode {
  const { jobId } = Route.useParams();
  const client = useQueryClient();
  const { t, tx, num, status, summary: formatSummary, errorMessage } = useAdminI18n();
  const label = (code: string): string => { const key = classLabel.get(code); return key === undefined ? status(code) : t(key); };
  const [filter, setFilter] = useState<(typeof classes)[number]>('all');
  const [decision, setDecision] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const job = useQuery({ queryKey: ['admin', 'job', jobId], queryFn: async () => { const { data, error } = await supabase.from('supplier_import_jobs').select('*, suppliers(legal_name)').eq('id', jobId).single(); if (error !== null) { throw new Error(error.message); } return data; } });
  const rows = useQuery({
    queryKey: ['admin', 'job-rows', jobId, filter, decision, search, page],
    queryFn: async () => {
      let query = supabase.from('supplier_import_rows').select('id,sheet,row_number,classification,decision,proposed,existing,errors', { count: 'exact' }).eq('job_id', jobId);
      if (filter !== 'all') { query = query.eq('classification', filter); }
      if (decision !== 'all') { query = query.eq('decision', decision); }
      if (search.trim() !== '') { query = query.ilike('match_key', `%${search.trim().toLowerCase().replaceAll(/[^\p{L}\p{N}]+/gu, '%')}%`); }
      const { data, error, count } = await query.order('sheet').order('row_number').range(page * PAGE, page * PAGE + PAGE - 1);
      if (error !== null) { throw new Error(error.message); }
      return { count: count ?? 0, rows: data.map((row) => ({ id: row.id, sheet: row.sheet, row_number: row.row_number, classification: row.classification, decision: row.decision, proposed: proposedSchema.parse(row.proposed), existing: existingSchema.parse(row.existing), errors: errorsSchema.parse(row.errors) })) };
    },
  });
  const refresh = async (): Promise<void> => { await client.invalidateQueries({ queryKey: ['admin'] }); };
  const setDecisions = useMutation({ mutationFn: async ({ ids, value }: Readonly<{ ids: ReadonlyArray<string>; value: string }>) => { const { error } = await supabase.from('supplier_import_rows').update({ decision: value }).in('id', [...ids]); if (error !== null) { throw new Error(error.message); } }, onSuccess: async () => { setSelected(new Set()); await refresh(); } });
  const approveFilter = useMutation({ mutationFn: async () => { let query = supabase.from('supplier_import_rows').update({ decision: 'approved' }).eq('job_id', jobId).eq('decision', 'pending').not('classification', 'in', '(invalid,duplicate)'); if (filter !== 'all') { query = query.eq('classification', filter); } const { error } = await query; if (error !== null) { throw new Error(error.message); } }, onSuccess: refresh });
  const edit = useMutation({ mutationFn: async ({ id, proposed }: Readonly<{ id: string; proposed: Proposed }>) => { const { error } = await supabase.from('supplier_import_rows').update({ proposed }).eq('id', id); if (error !== null) { throw new Error(error.message); } }, onSuccess: refresh });
  const commit = useMutation({ mutationFn: async () => { const { data, error } = await supabase.rpc('commit_supplier_import', { _job: jobId }); if (error !== null) { throw new Error(error.message); } return data; }, onSuccess: refresh });
  const reclassify = useMutation({ mutationFn: async () => { const { error } = await supabase.rpc('classify_import_job', { _job: jobId }); if (error !== null) { throw new Error(error.message); } }, onSuccess: refresh });
  const open = job.data?.status === 'review';
  const summary = z.record(z.string(), z.unknown()).safeParse(job.data?.summary);
  const total = rows.data?.count ?? 0;

  return (
    <>
      <PageHeader title={job.data === undefined ? t('Import review') : `${job.data.suppliers.legal_name} — ${job.data.filename}`} description={job.data === undefined ? '' : t('{sheets} worksheets · {rows} rows · status: {status}', { sheets: job.data.sheets_count, rows: num(job.data.total_rows), status: status(job.data.status) })} actions={open ? <><button type="button" className={ghostButtonClass} disabled={reclassify.isPending} onClick={() => { reclassify.mutate(); }}>{t('Re-run comparison')}</button><button type="button" className={buttonClass} disabled={commit.isPending} onClick={() => { if (window.confirm(t('Apply all approved rows to supplier records? Store prices and published products are not changed.'))) { commit.mutate(); } }}>{t('Commit approved rows')}</button></> : <Link to="/admin/history" className={ghostButtonClass}>{t('Import history')}</Link>} />
      {commit.isError ? <Panel className="mb-4 border-red-300"><p className="text-sm text-red-700">{errorMessage(commit.error)}</p></Panel> : null}
      {commit.isSuccess ? <Panel className="mb-4 border-emerald-300"><p className="text-sm text-emerald-800">{t('Import committed: {details}. New master products are drafts until you set a selling price and publish them.', { details: formatSummary(commit.data) })}</p></Panel> : null}
      <div className="mb-4 flex flex-wrap gap-2">
        {classes.map((item) => { const parsedCount = z.number().safeParse(summary.success ? summary.data[item] : null); const count = item === 'all' ? job.data?.total_rows : parsedCount.success ? parsedCount.data : undefined; return <button key={item} type="button" onClick={() => { setFilter(item); setPage(0); }} className={`rounded-full border px-3 py-1 text-xs font-medium ${filter === item ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'}`}>{item === 'all' ? t('All rows') : label(item)} {count === undefined ? '' : `(${num(count)})`}</button>; })}
      </div>
      <Panel className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_180px_auto_auto]">
        <input className={inputClass} placeholder={t('Search brand or model…')} aria-label={t('Search brand or model…')} value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} />
        <select aria-label={t('Decision')} className={inputClass} value={decision} onChange={(event) => { setDecision(event.target.value); setPage(0); }}><option value="all">{t('Any decision')}</option>{['pending', 'approved', 'rejected', 'excluded'].map((code) => <option key={code} value={code}>{status(code)}</option>)}</select>
        <button type="button" className={ghostButtonClass} disabled={!open || selected.size === 0} onClick={() => { setDecisions.mutate({ ids: [...selected], value: 'approved' }); }}>{t('Approve selected ({n})', { n: selected.size })}</button>
        <button type="button" className={ghostButtonClass} disabled={!open || approveFilter.isPending} onClick={() => { approveFilter.mutate(); }}>{t('Approve all pending in view')}</button>
      </Panel>
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500"><span className="text-emerald-700">■ {t('New')}</span><span className="text-amber-600">■ {t('Updated')}</span><span className="text-red-600">■ {t('Invalid / conflict')}</span><span className="text-sky-600">■ {t('Needs match decision')}</span><span>■ {t('Unchanged')}</span></div>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[1150px] text-xs">
          <thead className="bg-slate-50 text-left uppercase text-slate-500"><tr><th className="p-2"><input type="checkbox" aria-label={t('Select page')} onChange={(event) => { setSelected(event.target.checked ? new Set(rows.data?.rows.map((row) => row.id)) : new Set()); }} /></th><th className="p-2">{t('Source')}</th><th className="p-2">{t('Status')}</th><th className="p-2">{t('Product (proposed name)')}</th><th className="p-2">{t('Purchase price')}</th><th className="p-2">{t('Promo purchase')}</th><th className="p-2">{t('Stock')}</th><th className="p-2">{t('Warnings')}</th><th className="p-2">{t('Decision')}</th></tr></thead>
          <tbody>
            {rows.data?.rows.map((row) => (
              <tr key={row.id} className={`border-l-4 border-t border-t-slate-100 align-top ${classTone.get(row.classification) ?? ''}`}>
                <td className="p-2"><input type="checkbox" aria-label={t('Select row')} checked={selected.has(row.id)} onChange={(event) => { const next = new Set(selected); if (event.target.checked) { next.add(row.id); } else { next.delete(row.id); } setSelected(next); }} /></td>
                <td className="p-2 text-slate-500">{row.sheet}<br />{t('row {n}', { n: row.row_number ?? '—' })}</td>
                <td className="p-2 font-medium">{label(row.classification)}</td>
                <td className="w-[320px] p-2">
                  <input aria-label={t('Product name')} className={`${inputClass} h-8 text-xs`} disabled={!open || row.classification === 'missing'} defaultValue={row.proposed.name ?? ''} onBlur={(event) => { if (event.target.value !== row.proposed.name) { edit.mutate({ id: row.id, proposed: { ...row.proposed, name: event.target.value } }); } }} />
                  {row.existing?.name !== undefined && row.existing.name !== row.proposed.name ? <p className="mt-1 text-amber-700">{t('Was: {value}', { value: row.existing.name })}</p> : null}
                  <p className="mt-1 text-slate-500">{row.proposed.brand} · {row.proposed.model} · {row.proposed.category}</p>
                  {row.proposed.url !== undefined && row.proposed.url !== '' ? <a href={row.proposed.url} target="_blank" rel="noreferrer noopener" className="text-sky-700 underline">{t('Supplier link')}</a> : null}
                </td>
                <td className="p-2"><input type="number" step="0.01" className={`${inputClass} h-8 w-24 text-xs`} disabled={!open || row.classification === 'missing'} defaultValue={row.proposed.purchase_price ?? ''} onBlur={(event) => { const value = event.target.value === '' ? null : Number(event.target.value); if (value !== row.proposed.purchase_price) { edit.mutate({ id: row.id, proposed: { ...row.proposed, purchase_price: value } }); } }} /><p className="mt-1 text-slate-500">{t('Existing {value}', { value: money(row.existing?.purchase_price, num) })} {row.proposed.currency}</p><p className="font-semibold text-amber-700">{diff(row.existing?.purchase_price, row.proposed.purchase_price ?? null, num)}</p></td>
                <td className="p-2"><input type="number" step="0.01" className={`${inputClass} h-8 w-24 text-xs`} disabled={!open || row.classification === 'missing'} defaultValue={row.proposed.promo_price ?? ''} onBlur={(event) => { const value = event.target.value === '' ? null : Number(event.target.value); if (value !== row.proposed.promo_price) { edit.mutate({ id: row.id, proposed: { ...row.proposed, promo_price: value } }); } }} /><p className="mt-1 text-slate-500">{t('Existing {value}', { value: money(row.existing?.promo_price, num) })}</p><p className="font-semibold text-amber-700">{diff(row.existing?.promo_price, row.proposed.promo_price ?? null, num)}</p></td>
                <td className="max-w-[140px] p-2">{row.proposed.stock}{row.existing?.stock !== undefined && row.existing.stock !== row.proposed.stock ? <p className="text-amber-700">{t('Was: {value}', { value: row.existing.stock })}</p> : null}</td>
                <td className="max-w-[200px] p-2 text-red-700">{[...row.errors, ...(row.proposed.warnings ?? [])].map((text) => tx(text)).join('; ')}{row.classification === 'uncertain' ? <p className="text-sky-700">{t('A similar CET product exists. Approving creates a separate product.')}</p> : null}{row.classification === 'missing' ? <p className="text-slate-600">{t('Approve to mark as no longer supplied. Nothing is deleted.')}</p> : null}</td>
                <td className="p-2"><select aria-label={t('Decision')} className={`${inputClass} h-8 text-xs`} disabled={!open} value={row.decision} onChange={(event) => { setDecisions.mutate({ ids: [row.id], value: event.target.value }); }}><option value="pending">{status('pending')}</option><option value="approved" disabled={row.classification === 'invalid'}>{t('Approve')}</option><option value="rejected">{t('Reject')}</option><option value="excluded">{t('Exclude')}</option></select></td>
              </tr>
            ))}
            {rows.data?.rows.length === 0 ? <tr><td colSpan={9} className="p-6 text-center text-slate-500">{t('No rows match these filters.')}</td></tr> : null}
          </tbody>
        </table>
      </Panel>
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>{t('{from}–{to} of {total}', { from: num(total === 0 ? 0 : page * PAGE + 1), to: num(Math.min(total, page * PAGE + PAGE)), total: num(total) })}</span><span className="flex gap-2"><button type="button" className={ghostButtonClass} disabled={page === 0} onClick={() => { setPage(page - 1); }}>{t('Previous')}</button><button type="button" className={ghostButtonClass} disabled={(page + 1) * PAGE >= total} onClick={() => { setPage(page + 1); }}>{t('Next')}</button></span></div>
    </>
  );
}
