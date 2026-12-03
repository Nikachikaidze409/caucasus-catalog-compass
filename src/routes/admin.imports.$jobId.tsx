import { Link, createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import type { AdminKey } from '@/lib/admin-i18n';
import { PageHeader, Panel, buttonClass, ghostButtonClass, inputClass } from '@/components/admin/admin-shell';
import { normalizedSchema } from '@/lib/import-parser';
import { importIssueSuggestions } from '@/lib/import-diagnostics';
import { downloadText, toCsv } from '@/lib/admin-data';

export const Route = createFileRoute('/admin/imports/$jobId')({ component: Review });

const classes = ['all', 'new', 'changed', 'unchanged', 'duplicate', 'uncertain', 'invalid', 'missing'] as const;
const classLabel = new Map<string, AdminKey>(Object.entries({ new: 'New product', changed: 'Existing — changed', unchanged: 'Existing — unchanged', duplicate: 'Possible duplicate', uncertain: 'Uncertain match', invalid: 'Invalid or incomplete', missing: 'Missing from latest file' }));
const classTone = new Map<string, string>(Object.entries({ new: 'bg-emerald-50 border-l-emerald-500', changed: 'bg-amber-50 border-l-amber-500', unchanged: 'bg-slate-50 border-l-slate-300', duplicate: 'bg-red-50 border-l-red-500', uncertain: 'bg-sky-50 border-l-sky-500', invalid: 'bg-red-50 border-l-red-500', missing: 'bg-slate-100 border-l-slate-400' }));
const existingSchema = z.object({ name: z.string(), stock: z.string(), category: z.string(), purchase_price: z.number().nullable(), promo_price: z.number().nullable() }).partial().nullable();
const errorsSchema = z.array(z.string());
const PAGE = 50;
const proposedSchema = normalizedSchema.partial();
type Proposed = z.output<typeof proposedSchema>;
interface ReviewRow { id: string; sheet: string; row_number: number | null; classification: string; decision: string; proposed: Proposed; existing: z.output<typeof existingSchema>; errors: Array<string>; updated_at: string }
interface Correction { row: ReviewRow; value: Proposed }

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
  const [correction, setCorrection] = useState<Correction | null>(null);
  const job = useQuery({ queryKey: ['admin', 'job', jobId], queryFn: async () => { const { data, error } = await supabase.from('supplier_import_jobs').select('*, suppliers(legal_name)').eq('id', jobId).single(); if (error !== null) { throw new Error(error.message); } return data; } });
  const rows = useQuery({
    queryKey: ['admin', 'job-rows', jobId, filter, decision, search, page],
    queryFn: async () => {
      let query = supabase.from('supplier_import_rows').select('id,sheet,row_number,classification,decision,proposed,existing,errors,updated_at', { count: 'exact' }).eq('job_id', jobId);
      if (filter !== 'all') { query = query.eq('classification', filter); }
      if (decision !== 'all') { query = query.eq('decision', decision); }
      if (search.trim() !== '') { query = query.ilike('match_key', `%${search.trim().toLowerCase().replaceAll(/[^\p{L}\p{N}]+/gu, '%')}%`); }
      const { data, error, count } = await query.order('sheet').order('row_number').range(page * PAGE, page * PAGE + PAGE - 1);
      if (error !== null) { throw new Error(error.message); }
      return { count: count ?? 0, rows: data.map((row): ReviewRow => ({ id: row.id, sheet: row.sheet, row_number: row.row_number, classification: row.classification, decision: row.decision, proposed: proposedSchema.parse(row.proposed), existing: existingSchema.parse(row.existing), errors: errorsSchema.parse(row.errors), updated_at: row.updated_at })) };
    },
  });
  const correctionCount = useQuery({ queryKey: ['admin', 'row-corrections', correction?.row.id], enabled: correction !== null, queryFn: async () => {
    const { count, error } = await supabase.from('supplier_import_row_corrections').select('id', { count: 'exact', head: true }).eq('row_id', correction?.row.id ?? '');
    if (error !== null) { throw new Error(error.message); }
    return count ?? 0;
  } });
  const refresh = async (): Promise<void> => { await client.invalidateQueries({ queryKey: ['admin'] }); };
  const setDecisions = useMutation({ mutationFn: async ({ ids, value }: Readonly<{ ids: ReadonlyArray<string>; value: string }>) => { const { error } = await supabase.rpc('decide_import_rows', { _job: jobId, _ids: [...ids], _decision: value, _filter: 'all' }); if (error !== null) { throw new Error(error.message); } }, onSuccess: async () => { setSelected(new Set()); await refresh(); } });
  const approveFilter = useMutation({ mutationFn: async () => { const { error } = await supabase.rpc('decide_import_rows', { _job: jobId, _ids: [], _decision: 'approved', _filter: filter }); if (error !== null) { throw new Error(error.message); } }, onSuccess: refresh });
  const edit = useMutation({ mutationFn: async ({ id, proposed, expectedUpdatedAt }: Readonly<{ id: string; proposed: Proposed; expectedUpdatedAt: string }>) => {
    const { error } = await supabase.rpc('correct_import_row', { _row: id, _expected_updated_at: expectedUpdatedAt, _proposed: proposed });
    if (error !== null) { throw new Error(error.message); }
  }, onSuccess: async () => { setCorrection(null); await refresh(); } });
  const commit = useMutation({ mutationFn: async () => { const { data, error } = await supabase.rpc('commit_supplier_import', { _job: jobId }); if (error !== null) { throw new Error(error.message); } return data; }, onSuccess: refresh });
  const reclassify = useMutation({ mutationFn: async () => { const { error } = await supabase.rpc('classify_import_job', { _job: jobId }); if (error !== null) { throw new Error(error.message); } }, onSuccess: refresh });
  const report = useMutation({ mutationFn: async () => {
    const issueRows: Array<ReviewRow> = [];
    const loadPage = async (start: number): Promise<void> => {
      const { data, error } = await supabase.from('supplier_import_rows').select('id,sheet,row_number,classification,decision,proposed,existing,errors,updated_at').eq('job_id', jobId).in('classification', ['invalid', 'duplicate', 'uncertain']).order('sheet').order('row_number').range(start, start + 999);
      if (error !== null) { throw new Error(error.message); }
      issueRows.push(...data.map((row): ReviewRow => ({ id: row.id, sheet: row.sheet, row_number: row.row_number, classification: row.classification, decision: row.decision, proposed: proposedSchema.parse(row.proposed), existing: existingSchema.parse(row.existing), errors: errorsSchema.parse(row.errors), updated_at: row.updated_at })));
      if (data.length === 1000) { await loadPage(start + 1000); }
    };
    await loadPage(0);
    const reportHeaders: ReadonlyArray<AdminKey> = ['Worksheet', 'Row', 'Brand', 'Model', 'Validation error', 'Suggested correction'];
    const output: Array<Array<string | number | null>> = [reportHeaders.map((key) => t(key))];
    for (const row of issueRows) {
      const issues = row.errors.length > 0 ? row.errors.map((text) => tx(text)) : [label(row.classification)];
      const suggestions = importIssueSuggestions(row).map((key) => t(key));
      output.push([row.sheet, row.row_number, row.proposed.brand ?? '', row.proposed.model ?? '', issues.join('; '), suggestions.join(' ')]);
    }
    downloadText(`${job.data?.filename.replace(/\.[^.]+$/u, '') ?? 'import'}-issue-report.csv`, toCsv(output));
    return issueRows.length;
  } });
  const open = job.data?.status === 'review';
  const summary = z.record(z.string(), z.unknown()).safeParse(job.data?.summary);
  const total = rows.data?.count ?? 0;
  const failure = commit.error ?? reclassify.error ?? edit.error ?? setDecisions.error ?? approveFilter.error ?? report.error;
  const changeCorrection = (patch: Partial<Proposed>): void => { if (correction !== null) { setCorrection({ ...correction, value: { ...correction.value, ...patch } }); } };

  return (
    <>
      <PageHeader title={job.data === undefined ? t('Import review') : `${job.data.suppliers.legal_name} — ${job.data.filename}`} description={job.data === undefined ? '' : t('{sheets} worksheets · {rows} rows · status: {status}', { sheets: job.data.sheets_count, rows: num(job.data.total_rows), status: status(job.data.status) })} actions={<><button type="button" className={ghostButtonClass} disabled={report.isPending} onClick={() => { report.mutate(); }}>{report.isPending ? t('Preparing report…') : t('Download issue report')}</button>{open ? <><button type="button" className={ghostButtonClass} disabled={reclassify.isPending} onClick={() => { reclassify.mutate(); }}>{t('Re-run comparison')}</button><button type="button" className={buttonClass} disabled={commit.isPending} onClick={() => { if (window.confirm(t('Apply all approved rows to supplier records? Store prices and published products are not changed.'))) { commit.mutate(); } }}>{t('Commit approved rows')}</button></> : <Link to="/admin/history" className={ghostButtonClass}>{t('Import history')}</Link>}</>} />
      {failure === null ? null : <Panel className="mb-4 border-red-300"><p className="text-sm text-red-700">{errorMessage(failure)}</p></Panel>}
      {commit.isSuccess ? <Panel className="mb-4 border-emerald-300"><p className="text-sm text-emerald-800">{t('Import committed: {details}. New master products are drafts until you set a selling price and publish them.', { details: formatSummary(commit.data) })}</p></Panel> : null}
      {edit.isSuccess ? <Panel className="mb-4 border-emerald-300"><p className="text-sm text-emerald-800">{t('Correction saved and revalidated. Original supplier cells are unchanged.')}</p></Panel> : null}
      {report.isSuccess ? <p className="mb-3 text-sm text-emerald-700">{t('Issue report downloaded with {n} rows.', { n: num(report.data) })}</p> : null}
      <Panel className="mb-4"><p className="text-sm font-medium">{t('Invalid, duplicate and uncertain rows')}</p><p className="mt-1 text-xs text-muted-foreground">{t('Use the issue report to see worksheet, original row, model, validation error and suggested correction. Correct a row to revalidate it without uploading the workbook again. Every correction is audited and source cells are never overwritten.')}</p></Panel>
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
                  <p className="font-medium">{row.proposed.name ?? ''}</p>
                  {row.existing?.name !== undefined && row.existing.name !== row.proposed.name ? <p className="mt-1 text-amber-700">{t('Was: {value}', { value: row.existing.name })}</p> : null}
                  <p className="mt-1 text-slate-500">{row.proposed.brand} · {row.proposed.model} · {row.proposed.category}</p>
                  {row.proposed.url !== undefined && row.proposed.url !== '' ? <a href={row.proposed.url} target="_blank" rel="noreferrer noopener" className="text-sky-700 underline">{t('Supplier link')}</a> : null}
                  {open && row.classification !== 'missing' ? <button type="button" className={`${ghostButtonClass} mt-2`} onClick={() => { setCorrection({ row, value: row.proposed }); }}>{t('Correct and revalidate')}</button> : null}
                </td>
                <td className="p-2"><p>{money(row.proposed.purchase_price, num)} {row.proposed.currency}</p><p className="mt-1 text-slate-500">{t('Existing {value}', { value: money(row.existing?.purchase_price, num) })}</p><p className="font-semibold text-amber-700">{diff(row.existing?.purchase_price, row.proposed.purchase_price ?? null, num)}</p></td>
                <td className="p-2"><p>{money(row.proposed.promo_price, num)}</p><p className="mt-1 text-slate-500">{t('Existing {value}', { value: money(row.existing?.promo_price, num) })}</p><p className="font-semibold text-amber-700">{diff(row.existing?.promo_price, row.proposed.promo_price ?? null, num)}</p></td>
                <td className="max-w-[140px] p-2">{row.proposed.stock}{row.existing?.stock !== undefined && row.existing.stock !== row.proposed.stock ? <p className="text-amber-700">{t('Was: {value}', { value: row.existing.stock })}</p> : null}</td>
                <td className="max-w-[240px] p-2 text-red-700">{[...row.errors, ...(row.proposed.warnings ?? [])].map((text) => tx(text)).join('; ')}
                  {importIssueSuggestions(row).length > 0 ? <ul className="mt-1 list-disc pl-4 text-slate-600">{importIssueSuggestions(row).map((key) => <li key={key}>{t(key)}</li>)}</ul> : null}
                  {row.classification === 'missing' ? <p className="text-slate-600">{t('Approve to mark as no longer supplied. Nothing is deleted.')}</p> : null}
                </td>
                <td className="p-2"><select aria-label={t('Decision')} className={`${inputClass} h-8 text-xs`} disabled={!open} value={row.decision} onChange={(event) => { setDecisions.mutate({ ids: [row.id], value: event.target.value }); }}><option value="pending">{status('pending')}</option><option value="approved" disabled={row.classification === 'invalid' || row.classification === 'duplicate'}>{t('Approve')}</option><option value="rejected">{t('Reject')}</option><option value="excluded">{t('Exclude')}</option></select></td>
              </tr>
            ))}
            {rows.data?.rows.length === 0 ? <tr><td colSpan={9} className="p-6 text-center text-slate-500">{t('No rows match these filters.')}</td></tr> : null}
          </tbody>
        </table>
      </Panel>
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>{t('{from}–{to} of {total}', { from: num(total === 0 ? 0 : page * PAGE + 1), to: num(Math.min(total, page * PAGE + PAGE)), total: num(total) })}</span><span className="flex gap-2"><button type="button" className={ghostButtonClass} disabled={page === 0} onClick={() => { setPage(page - 1); }}>{t('Previous')}</button><button type="button" className={ghostButtonClass} disabled={(page + 1) * PAGE >= total} onClick={() => { setPage(page + 1); }}>{t('Next')}</button></span></div>
      {correction === null ? null : <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label={t('Correct and revalidate')}>
        <form className="grid w-full max-w-3xl gap-3 rounded-lg bg-background p-5 shadow-xl" onSubmit={(event) => { event.preventDefault(); edit.mutate({ id: correction.row.id, proposed: correction.value, expectedUpdatedAt: correction.row.updated_at }); }}>
          <div><h2 className="text-lg font-semibold">{t('Correct and revalidate')}</h2><p className="mt-1 text-xs text-muted-foreground">{correction.row.sheet} · {t('row {n}', { n: correction.row.row_number ?? '—' })} · {t('{n} previous corrections recorded', { n: num(correctionCount.data ?? 0) })}</p></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-medium">{t('Brand')}<input required className={inputClass} value={correction.value.brand ?? ''} onChange={(event) => { changeCorrection({ brand: event.target.value }); }} /></label>
            <label className="text-xs font-medium">{t('Model')}<input required className={inputClass} value={correction.value.model ?? ''} onChange={(event) => { changeCorrection({ model: event.target.value }); }} /></label>
            <label className="text-xs font-medium">{t('Supplier category')}<input className={inputClass} value={correction.value.category ?? ''} onChange={(event) => { changeCorrection({ category: event.target.value }); }} /></label>
            <label className="text-xs font-medium sm:col-span-2 lg:col-span-3">{t('Product name')}<input className={inputClass} value={correction.value.name ?? ''} onChange={(event) => { changeCorrection({ name: event.target.value }); }} /></label>
            <label className="text-xs font-medium">{t('Purchase price')}<input required min="0.01" step="0.01" type="number" className={inputClass} value={correction.value.purchase_price ?? ''} onChange={(event) => { changeCorrection({ purchase_price: event.target.value === '' ? null : Number(event.target.value) }); }} /></label>
            <label className="text-xs font-medium">{t('Promotional purchase price')}<input min="0" step="0.01" type="number" className={inputClass} value={correction.value.promo_price ?? ''} onChange={(event) => { changeCorrection({ promo_price: event.target.value === '' ? null : Number(event.target.value) }); }} /></label>
            <label className="text-xs font-medium">{t('Currency')}<input className={inputClass} value={correction.value.currency ?? ''} onChange={(event) => { changeCorrection({ currency: event.target.value.toUpperCase() }); }} /></label>
            <label className="text-xs font-medium">{t('Supplier product ID')}<input className={inputClass} value={correction.value.external_id ?? ''} onChange={(event) => { changeCorrection({ external_id: event.target.value }); }} /></label>
            <label className="text-xs font-medium">{t('Supplier SKU')}<input className={inputClass} value={correction.value.sku ?? ''} onChange={(event) => { changeCorrection({ sku: event.target.value }); }} /></label>
            <label className="text-xs font-medium">{t('Barcode')}<input className={inputClass} value={correction.value.barcode ?? ''} onChange={(event) => { changeCorrection({ barcode: event.target.value }); }} /></label>
            <label className="text-xs font-medium sm:col-span-2">{t('Stock / warehouse')}<input className={inputClass} value={correction.value.stock ?? ''} onChange={(event) => { changeCorrection({ stock: event.target.value }); }} /></label>
            <label className="text-xs font-medium">{t('Product URL')}<input type="url" className={inputClass} value={correction.value.url ?? ''} onChange={(event) => { changeCorrection({ url: event.target.value }); }} /></label>
            <label className="text-xs font-medium sm:col-span-2 lg:col-span-3">{t('Specifications')}<textarea className={`${inputClass} min-h-24 py-2`} value={correction.value.specs ?? ''} onChange={(event) => { changeCorrection({ specs: event.target.value }); }} /></label>
          </div>
          <p className="text-xs text-muted-foreground">{t('Only the proposed CET record is edited. Original worksheet cells, embedded links and incoming supplier values remain unchanged. Saving runs comparison again immediately.')}</p>
          {edit.error === null ? null : <p role="alert" className="text-sm text-destructive">{errorMessage(edit.error)}</p>}
          <div className="flex justify-end gap-2"><button type="button" className={ghostButtonClass} onClick={() => { setCorrection(null); }}>{t('Cancel')}</button><button type="submit" className={buttonClass} disabled={edit.isPending}>{edit.isPending ? t('Validating…') : t('Save correction and revalidate')}</button></div>
        </form>
      </div>}
    </>
  );
}
