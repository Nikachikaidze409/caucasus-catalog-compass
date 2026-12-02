import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PageHeader, Panel, buttonClass, errorText, inputClass } from '@/components/admin/admin-shell';
import { fieldLabels, headerSignature, importFieldSchema, importFields, mappingSchema, normalizeRow, parseWorkbook, suggestMapping } from '@/lib/import-parser';
import type { ColumnMapping, ParsedSheet } from '@/lib/import-parser';

export const Route = createFileRoute('/admin/imports/')({ component: NewImport });

async function sha256(buffer: ArrayBuffer): Promise<string> { const digest = await crypto.subtle.digest('SHA-256', buffer); return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join(''); }

function NewImport(): React.ReactNode {
  const navigate = useNavigate();
  const [supplierId, setSupplierId] = useState('');
  const [file, setFile] = useState<{ name: string; buffer: ArrayBuffer } | null>(null);
  const [sheets, setSheets] = useState<Array<ParsedSheet>>([]);
  const [included, setIncluded] = useState<Record<string, boolean>>({});
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [templateNote, setTemplateNote] = useState('');
  const [progress, setProgress] = useState('');
  const suppliers = useQuery({ queryKey: ['admin', 'suppliers'], queryFn: async () => { const { data, error } = await supabase.from('suppliers').select('*').order('legal_name'); if (error !== null) { throw new Error(error.message); } return data; } });
  const supplier = suppliers.data?.find((row) => row.id === supplierId);
  const headers = useMemo(() => [...new Set(sheets.filter((sheet) => included[sheet.name] === true).flatMap((sheet) => sheet.headers))], [sheets, included]);

  async function loadFile(selected: File): Promise<void> {
    const buffer = await selected.arrayBuffer();
    const parsed = parseWorkbook(buffer);
    setFile({ name: selected.name, buffer });
    setSheets(parsed);
    setIncluded(Object.fromEntries(parsed.map((sheet) => [sheet.name, true])));
    const allHeaders = [...new Set(parsed.flatMap((sheet) => sheet.headers))];
    let next = suggestMapping(allHeaders);
    let note = 'Suggested from column names — review every mapping.';
    if (supplierId !== '') {
      const { data } = await supabase.from('supplier_import_templates').select('version,mapping,header_signature').eq('supplier_id', supplierId).order('version', { ascending: false }).limit(1).maybeSingle();
      if (data !== null) {
        const saved = mappingSchema.safeParse(data.mapping);
        if (saved.success) { next = { ...next, ...Object.fromEntries(Object.entries(saved.data).filter(([header]) => allHeaders.includes(header))) }; note = data.header_signature === headerSignature(allHeaders) ? `Previously approved template v${data.version} applied — file structure is unchanged.` : `Template v${data.version} applied where columns match. The file structure changed; check the mapping.`; }
      }
    }
    setMapping(next);
    setTemplateNote(note);
  }

  const stage = useMutation({
    mutationFn: async () => {
      if (file === null || supplier === undefined) { throw new Error('Choose a supplier and a file'); }
      const fields = Object.values(mapping);
      if (!fields.includes('brand') || !fields.includes('model') || !fields.includes('purchase_price')) { throw new Error('Map at least Brand, Model and Purchase price'); }
      const key = `${supplier.id}:${await sha256(file.buffer)}`;
      const existing = await supabase.from('supplier_import_jobs').select('id').eq('idempotency_key', key).maybeSingle();
      if (existing.data !== null) { return existing.data.id; }
      const signature = headerSignature(headers);
      const latest = await supabase.from('supplier_import_templates').select('id,version,mapping').eq('supplier_id', supplier.id).order('version', { ascending: false }).limit(1).maybeSingle();
      let templateId = latest.data?.id ?? null;
      if (latest.data === null || JSON.stringify(latest.data.mapping) !== JSON.stringify(mapping)) {
        const created = await supabase.from('supplier_import_templates').insert({ supplier_id: supplier.id, version: (latest.data?.version ?? 0) + 1, mapping, header_signature: signature }).select('id').single();
        if (created.error !== null) { throw new Error(created.error.message); }
        templateId = created.data.id;
      }
      const active = sheets.filter((sheet) => included[sheet.name] === true);
      const total = active.reduce((sum, sheet) => sum + sheet.rows.length, 0);
      const job = await supabase.from('supplier_import_jobs').insert({ supplier_id: supplier.id, template_id: templateId, filename: file.name, idempotency_key: key, sheets_count: active.length, total_rows: total }).select('id').single();
      if (job.error !== null) { throw new Error(job.error.message); }
      const rows = active.flatMap((sheet) => sheet.rows.map((row) => { const normalized = normalizeRow(row, mapping, supplier.default_currency); return { job_id: job.data.id, sheet: sheet.name, row_number: row.row, raw: row.cells, hyperlinks: row.links, incoming: normalized.incoming, proposed: normalized.incoming, errors: normalized.errors, match_key: normalized.key }; }));
      setProgress(`Staging ${rows.length} rows`);
      const chunks = Array.from({ length: Math.ceil(rows.length / 500) }, (_, index) => rows.slice(index * 500, index * 500 + 500));
      const inserted = await Promise.all(chunks.map(async (chunk) => { const result = await supabase.from('supplier_import_rows').insert(chunk); return result; }));
      const failed = inserted.find((result) => result.error !== null);
      if (failed !== undefined && failed.error !== null) { throw new Error(failed.error.message); }
      setProgress('Comparing with existing supplier and CET products');
      const classified = await supabase.rpc('classify_import_job', { _job: job.data.id });
      if (classified.error !== null) { throw new Error(classified.error.message); }
      return job.data.id;
    },
    onSuccess: (jobId) => { void navigate({ to: '/admin/imports/$jobId', params: { jobId } }); },
  });

  return (
    <>
      <PageHeader title="New product import" description="Upload a supplier file. Nothing reaches the storefront until you approve it in the review workspace." />
      <Panel className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-medium text-slate-600">Supplier<select className={inputClass} value={supplierId} onChange={(event) => { setSupplierId(event.target.value); setSheets([]); setFile(null); }}><option value="">Choose supplier…</option>{suppliers.data?.flatMap((row) => (row.active ? [<option key={row.id} value={row.id}>{row.legal_name}</option>] : []))}</select></label>
          <label className="grid gap-1 text-xs font-medium text-slate-600">File (XLSX, XLS or CSV)<input type="file" accept=".xlsx,.xls,.csv" disabled={supplierId === ''} className="text-sm" onChange={(event) => { const selected = event.target.files?.[0]; if (selected !== undefined) { void loadFile(selected); } }} /></label>
        </div>
        <p className="mt-3 text-xs text-slate-500">Secret key / API import: coming soon. It will be enabled once the supplier provides its API documentation and will use this same review pipeline.</p>
      </Panel>
      {sheets.length === 0 ? null : (
        <>
          <Panel className="mb-4">
            <h2 className="mb-3 font-semibold">Worksheets detected: {sheets.length}</h2>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {sheets.map((sheet) => { const links = sheet.rows.reduce((sum, row) => sum + Object.keys(row.links).length, 0); return <label key={sheet.name} className="flex items-start gap-2 rounded-md border border-slate-200 p-3 text-sm"><input type="checkbox" checked={included[sheet.name] === true} onChange={(event) => { setIncluded({ ...included, [sheet.name]: event.target.checked }); }} /><span className="min-w-0"><span className="block truncate font-medium">{sheet.name}</span><span className="text-xs text-slate-500">{sheet.rows.length} rows · header on row {sheet.headerRow} · {links} embedded links</span></span></label>; })}
            </div>
          </Panel>
          <Panel className="mb-4">
            <h2 className="font-semibold">Column mapping</h2>
            <p className="mb-3 text-xs text-slate-500">{templateNote} The mapping is saved as a versioned template for this supplier.</p>
            <div className="grid gap-2">
              {headers.map((header) => { const sample = sheets.flatMap((sheet) => sheet.rows.slice(0, 3).map((row) => row.cells[header] ?? '')).find((value) => value !== '') ?? '—'; return (
                <div key={header} className="grid grid-cols-1 items-center gap-2 border-b border-slate-100 pb-2 sm:grid-cols-[220px_240px_minmax(0,1fr)]">
                  <span className="truncate text-sm font-medium">{header}</span>
                  <select className={inputClass} value={mapping[header] ?? 'ignore'} onChange={(event) => { setMapping({ ...mapping, [header]: importFieldSchema.parse(event.target.value) }); }}>{importFields.map((field) => <option key={field} value={field}>{fieldLabels[field]}</option>)}</select>
                  <span className="truncate text-xs text-slate-500">e.g. {sample}</span>
                </div>
              ); })}
            </div>
            {stage.isError ? <p className="mt-3 text-sm text-red-700">{errorText(stage.error)}</p> : null}
            <div className="mt-4 flex items-center gap-3"><button type="button" className={buttonClass} disabled={stage.isPending} onClick={() => { stage.mutate(); }}>Compare and open review</button><span className="text-xs text-slate-500">{stage.isPending ? progress : ''}</span></div>
          </Panel>
        </>
      )}
    </>
  );
}
