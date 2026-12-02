import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { PageHeader, Panel, buttonClass, errorText, ghostButtonClass, inputClass } from '@/components/admin/admin-shell';

export const Route = createFileRoute('/admin/suppliers')({ component: Suppliers });

const supplierSchema = z.object({ legal_name: z.string().trim().min(2).max(200), commercial_name: z.string().trim().max(200), identification_number: z.string().trim().max(50), contact_person: z.string().trim().max(120), email: z.union([z.literal(''), z.email()]), phone: z.string().trim().max(40), website: z.union([z.literal(''), z.url()]), default_currency: z.enum(['GEL', 'USD', 'EUR']), payment_terms: z.string().max(500), delivery_terms: z.string().max(500), notes: z.string().max(4000), active: z.boolean(), import_method: z.literal('file') });
type SupplierForm = z.infer<typeof supplierSchema>;
const empty: SupplierForm = { legal_name: '', commercial_name: '', identification_number: '', contact_person: '', email: '', phone: '', website: '', default_currency: 'GEL', payment_terms: '', delivery_terms: '', notes: '', active: true, import_method: 'file' };
const textFields: ReadonlyArray<readonly [keyof SupplierForm, string]> = [['legal_name', 'Legal company name'], ['commercial_name', 'Commercial name'], ['identification_number', 'Identification number'], ['contact_person', 'Contact person'], ['email', 'Email'], ['phone', 'Phone'], ['website', 'Website'], ['payment_terms', 'Payment terms'], ['delivery_terms', 'Delivery terms']];

function Suppliers(): React.ReactNode {
  const client = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<SupplierForm>(empty);
  const list = useQuery({ queryKey: ['admin', 'suppliers'], queryFn: async () => { const { data, error } = await supabase.from('suppliers').select('*').order('legal_name'); if (error !== null) { throw new Error(error.message); } return data; } });
  const counts = useQuery({ queryKey: ['admin', 'supplier-counts'], queryFn: async () => { const { data, error } = await supabase.from('supplier_products').select('supplier_id').is('missing_since', null).limit(50_000); if (error !== null) { throw new Error(error.message); } const map = new Map<string, number>(); for (const row of data) { map.set(row.supplier_id, (map.get(row.supplier_id) ?? 0) + 1); } return map; } });
  const save = useMutation({
    mutationFn: async () => {
      const parsed = supplierSchema.parse(form);
      const result = editing === 'new' ? await supabase.from('suppliers').insert(parsed) : await supabase.from('suppliers').update({ ...parsed, updated_at: new Date().toISOString() }).eq('id', editing ?? '');
      if (result.error !== null) { throw new Error(result.error.message); }
    },
    onSuccess: async () => { setEditing(null); await client.invalidateQueries({ queryKey: ['admin'] }); },
  });
  function edit(row: Readonly<Tables<'suppliers'>>): void { setEditing(row.id); setForm({ legal_name: row.legal_name, commercial_name: row.commercial_name, identification_number: row.identification_number, contact_person: row.contact_person, email: row.email, phone: row.phone, website: row.website, default_currency: row.default_currency === 'USD' || row.default_currency === 'EUR' ? row.default_currency : 'GEL', payment_terms: row.payment_terms, delivery_terms: row.delivery_terms, notes: row.notes, active: row.active, import_method: 'file' }); }
  return (
    <>
      <PageHeader title="Suppliers" description="Private supplier records. Never visible to customers." actions={<button type="button" className={buttonClass} onClick={() => { setEditing('new'); setForm(empty); }}>Add supplier</button>} />
      {editing === null ? null : (
        <Panel className="mb-6">
          <h2 className="mb-4 font-semibold">{editing === 'new' ? 'New supplier' : 'Edit supplier'}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {textFields.map(([key, label]) => <label key={key} className="grid gap-1 text-xs font-medium text-slate-600">{label}<input className={inputClass} value={String(form[key])} onChange={(event) => { setForm({ ...form, [key]: event.target.value }); }} /></label>)}
            <label className="grid gap-1 text-xs font-medium text-slate-600">Default currency<select className={inputClass} value={form.default_currency} onChange={(event) => { setForm({ ...form, default_currency: z.enum(['GEL', 'USD', 'EUR']).parse(event.target.value) }); }}><option>GEL</option><option>USD</option><option>EUR</option></select></label>
            <label className="grid gap-1 text-xs font-medium text-slate-600">Import method<select className={inputClass} value="file" onChange={() => { setForm({ ...form, import_method: 'file' }); }}><option value="file">Excel / file import</option><option value="api" disabled>Secret key / API integration — coming soon</option></select></label>
            <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={form.active} onChange={(event) => { setForm({ ...form, active: event.target.checked }); }} />Active supplier</label>
          </div>
          <label className="mt-3 grid gap-1 text-xs font-medium text-slate-600">Internal notes<textarea className={`${inputClass} h-20 py-2`} value={form.notes} onChange={(event) => { setForm({ ...form, notes: event.target.value }); }} /></label>
          {save.isError ? <p className="mt-3 text-sm text-red-700">{errorText(save.error)}</p> : null}
          <div className="mt-4 flex gap-2"><button type="button" className={buttonClass} disabled={save.isPending} onClick={() => { save.mutate(); }}>Save supplier</button><button type="button" className={ghostButtonClass} onClick={() => { setEditing(null); }}>Cancel</button></div>
        </Panel>
      )}
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3">Supplier</th><th className="p-3">Contact</th><th className="p-3">Currency</th><th className="p-3">Products</th><th className="p-3">Last import</th><th className="p-3">Status</th><th /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {list.data?.map((row) => <tr key={row.id}><td className="p-3"><p className="font-semibold">{row.legal_name}</p><p className="text-xs text-slate-500">{row.commercial_name} {row.identification_number}</p></td><td className="p-3 text-xs">{row.contact_person}<br />{row.email} {row.phone}</td><td className="p-3">{row.default_currency}</td><td className="p-3 tabular-nums">{counts.data?.get(row.id) ?? 0}</td><td className="p-3 text-xs">{row.last_import_at === null ? 'Never' : new Date(row.last_import_at).toLocaleString('en-GB')}</td><td className="p-3">{row.active ? 'Active' : 'Inactive'}</td><td className="p-3 text-right"><button type="button" className={ghostButtonClass} onClick={() => { edit(row); }}>Edit</button></td></tr>)}
            {list.data?.length === 0 ? <tr><td colSpan={7} className="p-6 text-center text-slate-500">No suppliers yet.</td></tr> : null}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
