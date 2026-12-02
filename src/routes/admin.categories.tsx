import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { PageHeader, Panel, buttonClass, errorText, ghostButtonClass, inputClass } from '@/components/admin/admin-shell';
import { localizedSchema } from '@/lib/store';

export const Route = createFileRoute('/admin/categories')({ component: Categories });
const formSchema = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/u, 'Slug: lowercase letters, numbers and hyphens'), names: localizedSchema.refine((names) => names.ka.trim() !== '' && names.en.trim() !== '' && names.ru.trim() !== '', 'Enter all three names'), parent_id: z.string().nullable(), position: z.number().int() });

function Categories(): React.ReactNode {
  const client = useQueryClient();
  const [form, setForm] = useState({ slug: '', ka: '', en: '', ru: '', parent: '', position: '0' });
  const list = useQuery({ queryKey: ['admin', 'categories'], queryFn: async () => { const { data, error } = await supabase.from('categories').select('*').order('position'); if (error !== null) { throw new Error(error.message); } return data; } });
  const add = useMutation({ mutationFn: async () => { const row = formSchema.parse({ slug: form.slug, names: { ka: form.ka, en: form.en, ru: form.ru }, parent_id: form.parent === '' ? null : form.parent, position: Number(form.position) }); const { error } = await supabase.from('categories').insert(row); if (error !== null) { throw new Error(error.message); } }, onSuccess: async () => { setForm({ slug: '', ka: '', en: '', ru: '', parent: '', position: '0' }); await client.invalidateQueries({ queryKey: ['admin'] }); } });
  const toggle = useMutation({ mutationFn: async ({ id, active }: Readonly<{ id: string; active: boolean }>) => { const { error } = await supabase.from('categories').update({ active }).eq('id', id); if (error !== null) { throw new Error(error.message); } }, onSuccess: async () => { await client.invalidateQueries({ queryKey: ['admin'] }); } });
  const rows = list.data ?? [];
  const name = (id: string | null): string => { const found = rows.find((row) => row.id === id); return found === undefined ? '' : localizedSchema.parse(found.names).en; };
  const depth = (id: string | null, seen = 0): number => { const found = rows.find((row) => row.id === id); return found === undefined || seen > 20 ? 0 : 1 + depth(found.parent_id, seen + 1); };
  return (
    <>
      <PageHeader title="Categories and subcategories" description="Unlimited nesting. Names in Georgian, English and Russian." />
      <Panel className="mb-4">
        <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-6">
          <input className={inputClass} placeholder="slug" value={form.slug} onChange={(event) => { setForm({ ...form, slug: event.target.value }); }} />
          <input className={inputClass} placeholder="ქართული" value={form.ka} onChange={(event) => { setForm({ ...form, ka: event.target.value }); }} />
          <input className={inputClass} placeholder="English" value={form.en} onChange={(event) => { setForm({ ...form, en: event.target.value }); }} />
          <input className={inputClass} placeholder="Русский" value={form.ru} onChange={(event) => { setForm({ ...form, ru: event.target.value }); }} />
          <select className={inputClass} value={form.parent} onChange={(event) => { setForm({ ...form, parent: event.target.value }); }}><option value="">Top level</option>{rows.map((row) => <option key={row.id} value={row.id}>{'— '.repeat(depth(row.parent_id))}{localizedSchema.parse(row.names).en}</option>)}</select>
          <button type="button" className={buttonClass} onClick={() => { add.mutate(); }}>Add category</button>
        </div>
        {add.isError ? <p className="mt-2 text-sm text-red-700">{errorText(add.error)}</p> : null}
      </Panel>
      <Panel className="p-0"><ul className="divide-y divide-slate-100 text-sm">{rows.map((row) => { const names = localizedSchema.parse(row.names); return <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3" style={{ paddingLeft: `${12 + depth(row.parent_id) * 20}px` }}><span className="min-w-0 truncate"><b>{names.en}</b> · {names.ka} · {names.ru} <span className="text-xs text-slate-500">/{row.slug}{row.parent_id === null ? '' : ` in ${name(row.parent_id)}`}</span></span><button type="button" className={ghostButtonClass} onClick={() => { toggle.mutate({ id: row.id, active: !row.active }); }}>{row.active ? 'Hide' : 'Show'}</button></li>; })}</ul></Panel>
    </>
  );
}
