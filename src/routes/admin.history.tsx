import { Link, createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { translateAdmin } from '@/lib/admin-i18n';
import type { AdminKey, AdminLocale } from '@/lib/admin-i18n';
import { PageHeader, Panel, ghostButtonClass } from '@/components/admin/admin-shell';
import { downloadText, toCsv } from '@/lib/admin-data';

export const Route = createFileRoute('/admin/history')({ component: History });
const proposedSchema = z.object({ name: z.string().optional(), brand: z.string().optional(), model: z.string().optional(), purchase_price: z.number().nullable().optional(), promo_price: z.number().nullable().optional(), stock: z.string().optional(), url: z.string().optional() });
const existingSchema = z.object({ purchase_price: z.number().nullable().optional(), promo_price: z.number().nullable().optional() }).nullable();

const exportHeaders: ReadonlyArray<AdminKey> = ['Worksheet', 'Row', 'Status', 'Decision', 'Brand', 'Model', 'Name', 'Previous purchase price', 'New purchase price', 'Previous promo', 'New promo', 'Stock', 'Supplier link', 'Errors'];

async function exportJob(jobId: string, filename: string, locale: AdminLocale, status: (code: string) => string, tx: (text: string) => string): Promise<void> {
  const out: Array<Array<string | number | null>> = [exportHeaders.map((key) => translateAdmin(locale, key))];
  const head = await supabase.from('supplier_import_rows').select('id', { count: 'exact', head: true }).eq('job_id', jobId);
  const pages = Array.from({ length: Math.ceil((head.count ?? 0) / 1000) }, (_, index) => index * 1000);
  const results = await Promise.all(pages.map(async (start) => { const result = await supabase.from('supplier_import_rows').select('sheet,row_number,classification,decision,proposed,existing,errors').eq('job_id', jobId).order('sheet').order('row_number').range(start, start + 999); return result; }));
  for (const { data, error } of results) {
    if (error !== null) { throw new Error(error.message); }
    for (const row of data) { const p = proposedSchema.parse(row.proposed); const e = existingSchema.parse(row.existing); out.push([row.sheet, row.row_number, status(row.classification), status(row.decision), p.brand ?? '', p.model ?? '', p.name ?? '', e?.purchase_price ?? null, p.purchase_price ?? null, e?.promo_price ?? null, p.promo_price ?? null, p.stock ?? '', p.url ?? '', z.array(z.string()).parse(row.errors).map((text) => tx(text)).join('; ')]); }
  }
  downloadText(`${filename.replace(/\.[^.]+$/u, '')}-import-results.csv`, toCsv(out));
}

function History(): React.ReactNode {
  const client = useQueryClient();
  const { t, tx, locale, status, num, dateTime, summary, errorMessage } = useAdminI18n();
  const jobs = useQuery({ queryKey: ['admin', 'jobs'], queryFn: async () => { const { data, error } = await supabase.from('supplier_import_jobs').select('*, suppliers(legal_name)').order('created_at', { ascending: false }).limit(200); if (error !== null) { throw new Error(error.message); } return data; } });
  const rollback = useMutation({ mutationFn: async (job: string) => { const { data, error } = await supabase.rpc('rollback_supplier_import', { _job: job }); if (error !== null) { throw new Error(error.message); } return data; }, onSuccess: async () => { await client.invalidateQueries({ queryKey: ['admin'] }); } });
  const remove = useMutation({ mutationFn: async (job: string) => { const { error } = await supabase.rpc('delete_supplier_import', { _job: job }); if (error !== null) { throw new Error(error.message); } }, onSuccess: async () => { await client.invalidateQueries({ queryKey: ['admin'] }); } });
  return (
    <>
      <PageHeader title={t('Import history')} description={t('Permanent audit of every supplier file, with downloadable results.')} />
      {rollback.isError ? <p className="mb-3 text-sm text-red-700">{errorMessage(rollback.error)}</p> : null}
      {rollback.isSuccess ? <p className="mb-3 text-sm text-emerald-700">{t('Rollback finished: {details}. Records changed by later imports were left untouched.', { details: summary(rollback.data) })}</p> : null}
      {remove.isError ? <p className="mb-3 text-sm text-red-700">{errorMessage(remove.error)}</p> : null}
      {remove.isSuccess ? <p className="mb-3 text-sm text-emerald-700">{t('Import deleted.')}</p> : null}
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3">{t('Date')}</th><th className="p-3">{t('Supplier / file')}</th><th className="p-3">{t('Sheets')}</th><th className="p-3">{t('Rows')}</th><th className="p-3">{t('Comparison')}</th><th className="p-3">{t('Status')}</th><th /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {jobs.data?.map((job) => (
              <tr key={job.id}>
                <td className="p-3 text-xs">{dateTime(job.created_at)}</td>
                <td className="p-3"><Link to="/admin/imports/$jobId" params={{ jobId: job.id }} className="font-medium hover:underline">{job.suppliers.legal_name}</Link><p className="text-xs text-slate-500">{job.filename}</p></td>
                <td className="p-3">{num(job.sheets_count)}</td><td className="p-3">{num(job.total_rows)}</td>
                <td className="max-w-[300px] p-3 text-xs text-slate-600">{summary(job.summary)}</td>
                <td className="p-3">{status(job.status)}</td>
                <td className="flex gap-2 p-3"><button type="button" className={ghostButtonClass} aria-label={t('Download results as CSV')} title={t('Download results as CSV')} onClick={() => { void exportJob(job.id, job.filename, locale, status, tx); }}>CSV</button>{job.status === 'committed' ? <button type="button" className={ghostButtonClass} disabled={rollback.isPending} onClick={() => { if (window.confirm(t('Roll back this import where it is safe to do so?'))) { rollback.mutate(job.id); } }}>{t('Roll back')}</button> : null}{job.status === 'review' || job.status === 'staging' ? <button type="button" className={`${ghostButtonClass} text-red-700`} disabled={remove.isPending} onClick={() => { if (window.confirm(t('Delete this import that is still in review? Its staged rows will be removed; supplier records are not changed.'))) { remove.mutate(job.id); } }}>{t('Delete')}</button> : null}</td>
              </tr>
            ))}
            {jobs.data?.length === 0 ? <tr><td colSpan={7} className="p-6 text-center text-slate-500">{t('No imports yet.')}</td></tr> : null}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
