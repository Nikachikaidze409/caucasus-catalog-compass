import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { PageHeader, Panel, buttonClass, inputClass } from '@/components/admin/admin-shell';
import { fieldLabels, headerSignature, importFieldSchema, importFields, mappingSchema, normalizeRow, parseWorkbook, suggestMapping } from '@/lib/import-parser';
import type { ColumnMapping, ParsedSheet } from '@/lib/import-parser';

export const Route = createFileRoute('/admin/imports/')({ head: () => ({ meta: [{ title: 'CET — Supplier imports' }, { name: 'description', content: 'Upload and review CET supplier spreadsheets safely.' }, { property: 'og:title', content: 'CET — Supplier imports' }, { property: 'og:description', content: 'Upload and review CET supplier spreadsheets safely.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }), component: NewImport });

async function sha256(buffer: ArrayBuffer): Promise<string> { const digest = await crypto.subtle.digest('SHA-256', buffer); return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join(''); }

function NewImport(): React.ReactNode {
  const navigate = useNavigate();
  const { t, tx, num, errorMessage } = useAdminI18n();
  const [readError, setReadError] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [file, setFile] = useState<{ name: string; buffer: ArrayBuffer } | null>(null);
  const [sheets, setSheets] = useState<Array<ParsedSheet>>([]);
  const [included, setIncluded] = useState<Record<string, boolean>>({});
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [templateNote, setTemplateNote] = useState('');
  const [progress, setProgress] = useState('');
  const stagingToken = useRef('');
  const suppliers = useQuery({ queryKey: ['admin', 'suppliers'], queryFn: async () => { const { data, error } = await supabase.from('suppliers').select('*').order('legal_name'); if (error !== null) { throw new Error(error.message); } return data; } });
  const supplier = suppliers.data?.find((row) => row.id === supplierId);
  const headers = useMemo(() => [...new Set(sheets.filter((sheet) => included[sheet.name] === true).flatMap((sheet) => sheet.headers))], [sheets, included]);

  async function loadFile(selected: File): Promise<void> {
    const buffer = await selected.arrayBuffer();
    let parsed: Array<ParsedSheet>;
    try { parsed = parseWorkbook(buffer); setReadError(''); } catch { setReadError(t('Could not read this file. Check that it is a valid XLSX, XLS or CSV file.')); return; }
    setFile({ name: selected.name, buffer });
    setSheets(parsed);
    setIncluded(Object.fromEntries(parsed.map((sheet) => [sheet.name, true])));
    const allHeaders = [...new Set(parsed.flatMap((sheet) => sheet.headers))];
    let next = suggestMapping(allHeaders);
    let note = t('Suggested from column names — review every mapping.');
    if (supplierId !== '') {
      const { data } = await supabase.from('supplier_import_templates').select('version,mapping,header_signature').eq('supplier_id', supplierId).order('version', { ascending: false }).limit(1).maybeSingle();
      if (data !== null) {
        const saved = mappingSchema.safeParse(data.mapping);
        if (saved.success) { next = { ...next, ...Object.fromEntries(Object.entries(saved.data).filter(([header]) => allHeaders.includes(header))) }; note = data.header_signature === headerSignature(allHeaders) ? t('Previously approved template v{v} applied — file structure is unchanged.', { v: data.version }) : t('Template v{v} applied where columns match. The file structure changed; check the mapping.', { v: data.version }); }
      }
    }
    setMapping(next);
    setTemplateNote(note);
  }

  const stageRows = async (jobId: string, active: typeof sheets, token: string): Promise<void> => {
    if (supplier === undefined) { return; }
    const rows = active.flatMap((sheet) => sheet.rows.map((row) => { const normalized = normalizeRow(row, mapping, supplier.default_currency); return { sheet: sheet.name, row_number: row.row, raw: row.cells, hyperlinks: row.links, incoming: normalized.incoming, proposed: normalized.incoming, errors: normalized.errors, match_key: normalized.key }; }));
    const chunks = Array.from({ length: Math.ceil(rows.length / 500) }, (_, index) => rows.slice(index * 500, index * 500 + 500));
    await chunks.reduce<Promise<void>>(async (previous, chunk, index) => {
      await previous;
      setProgress(t('Staging {n} rows', { n: `${num(Math.min(rows.length, (index + 1) * 500))} / ${num(rows.length)}` }));
      let result = await supabase.rpc('stage_import_rows', { _job: jobId, _token: token, _rows: chunk });
      if (result.error !== null) { result = await supabase.rpc('stage_import_rows', { _job: jobId, _token: token, _rows: chunk }); }
      if (result.error !== null) { throw new Error(t('The upload was interrupted. Upload the same file again to resume.')); }
    }, Promise.resolve());
    setProgress(t('Comparing with existing supplier and CET products'));
    const classified = await supabase.rpc('classify_import_job', { _job: jobId });
    if (classified.error !== null) { throw new Error(classified.error.message); }
  };
  const stage = useMutation({
    mutationFn: async () => {
      if (file === null || supplier === undefined) { throw new Error(t('Choose a supplier and a file')); }
      const fields = Object.values(mapping);
      if (!fields.includes('brand') || !fields.includes('model') || !fields.includes('purchase_price')) { throw new Error(t('Map at least Brand, Model and Purchase price')); }
      const key = `${supplier.id}:${await sha256(file.buffer)}`;
      if (stagingToken.current === '') { stagingToken.current = crypto.randomUUID(); }
      const token = stagingToken.current;
      const existing = await supabase.from('supplier_import_jobs').select('id,status').eq('idempotency_key', key).maybeSingle();
      if (existing.data !== null && existing.data.status !== 'staging') { return existing.data.id; }
      const active = sheets.filter((sheet) => included[sheet.name] === true);
      const total = active.reduce((sum, sheet) => sum + sheet.rows.length, 0);
      if (existing.data !== null) {
        setProgress(t('Resuming an interrupted import'));
        const begun = await supabase.rpc('begin_import_staging', { _job: existing.data.id, _token: token, _total: total, _sheets: active.length });
        if (begun.error !== null) { throw new Error(begun.error.message); }
        await stageRows(existing.data.id, active, token);
        return existing.data.id;
      }
      const signature = headerSignature(headers);
      const latest = await supabase.from('supplier_import_templates').select('id,version,mapping').eq('supplier_id', supplier.id).order('version', { ascending: false }).limit(1).maybeSingle();
      let templateId = latest.data?.id ?? null;
      if (latest.data === null || JSON.stringify(latest.data.mapping) !== JSON.stringify(mapping)) {
        const created = await supabase.from('supplier_import_templates').insert({ supplier_id: supplier.id, version: (latest.data?.version ?? 0) + 1, mapping, header_signature: signature }).select('id').single();
        if (created.error !== null) { throw new Error(created.error.message); }
        templateId = created.data.id;
      }
      const job = await supabase.from('supplier_import_jobs').insert({ supplier_id: supplier.id, template_id: templateId, filename: file.name, idempotency_key: key, sheets_count: active.length, total_rows: total }).select('id').single();
      if (job.error !== null) { throw new Error(job.error.message); }
      const begun = await supabase.rpc('begin_import_staging', { _job: job.data.id, _token: token, _total: total, _sheets: active.length });
      if (begun.error !== null) { throw new Error(begun.error.message); }
      await stageRows(job.data.id, active, token);
      return job.data.id;
    },
    onSuccess: (jobId) => { stagingToken.current = ''; void navigate({ to: '/admin/imports/$jobId', params: { jobId } }); },
  });

  return (
    <>
      <PageHeader title={t('New product import')} description={t('Upload a supplier file. Nothing reaches the storefront until you approve it in the review workspace.')} />
      <Panel className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-medium text-slate-600">{t('Supplier')}<select className={inputClass} value={supplierId} onChange={(event) => { stagingToken.current = ''; setSupplierId(event.target.value); setSheets([]); setFile(null); }}><option value="">{t('Choose supplier…')}</option>{suppliers.data?.flatMap((row) => (row.active ? [<option key={row.id} value={row.id}>{row.legal_name}</option>] : []))}</select></label>
          <label className="grid gap-1 text-xs font-medium text-slate-600">{t('File (XLSX, XLS or CSV)')}<input type="file" accept=".xlsx,.xls,.csv" disabled={supplierId === ''} className="text-sm" onChange={(event) => { const selected = event.target.files?.[0]; if (selected !== undefined) { void loadFile(selected); } }} /></label>
        </div>
        <p className="mt-3 text-xs text-slate-500">{t('Secret key / API import: coming soon. It will be enabled once the supplier provides its API documentation and will use this same review pipeline.')}</p>
        {readError === '' ? null : <p className="mt-2 text-sm text-red-700">{readError}</p>}
      </Panel>
      {sheets.length === 0 ? null : (
        <>
          <Panel className="mb-4">
            <h2 className="mb-3 font-semibold">{t('Worksheets detected: {n}', { n: sheets.length })}</h2>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {sheets.map((sheet) => { const links = sheet.rows.reduce((sum, row) => sum + Object.keys(row.links).length, 0); return <label key={sheet.name} className="flex items-start gap-2 rounded-md border border-slate-200 p-3 text-sm"><input type="checkbox" checked={included[sheet.name] === true} onChange={(event) => { setIncluded({ ...included, [sheet.name]: event.target.checked }); }} /><span className="min-w-0"><span className="block truncate font-medium">{sheet.name}</span><span className="text-xs text-slate-500">{t('{rows} rows · header on row {header} · {links} embedded links', { rows: num(sheet.rows.length), header: sheet.headerRow, links: num(links) })}</span></span></label>; })}
            </div>
          </Panel>
          <Panel className="mb-4">
            <h2 className="font-semibold">{t('Column mapping')}</h2>
            <p className="mb-3 text-xs text-slate-500">{templateNote} {t('The mapping is saved as a versioned template for this supplier.')}</p>
            <div className="grid gap-2">
              {headers.map((header) => { const sample = sheets.flatMap((sheet) => sheet.rows.slice(0, 3).map((row) => row.cells[header] ?? '')).find((value) => value !== '') ?? '—'; return (
                <div key={header} className="grid grid-cols-1 items-center gap-2 border-b border-slate-100 pb-2 sm:grid-cols-[220px_240px_minmax(0,1fr)]">
                  <span className="truncate text-sm font-medium">{header}</span>
                  <select aria-label={header} className={inputClass} value={mapping[header] ?? 'ignore'} onChange={(event) => { setMapping({ ...mapping, [header]: importFieldSchema.parse(event.target.value) }); }}>{importFields.map((field) => <option key={field} value={field}>{tx(fieldLabels[field])}</option>)}</select>
                  <span className="truncate text-xs text-slate-500">{t('e.g. {sample}', { sample })}</span>
                </div>
              ); })}
            </div>
            {stage.isError ? <p className="mt-3 text-sm text-red-700">{errorMessage(stage.error)}</p> : null}
            <div className="mt-4 flex items-center gap-3"><button type="button" className={buttonClass} disabled={stage.isPending} onClick={() => { stage.mutate(); }}>{t('Compare and open review')}</button><span className="text-xs text-slate-500">{stage.isPending ? progress : ''}</span></div>
          </Panel>
        </>
      )}
    </>
  );
}
