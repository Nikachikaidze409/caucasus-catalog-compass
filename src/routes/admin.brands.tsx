import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { PageHeader, Panel, buttonClass, inputClass } from '@/components/admin/admin-shell';

export const Route = createFileRoute('/admin/brands')({ component: Brands });

function Brands(): React.ReactNode {
  const client = useQueryClient();
  const { t, errorMessage } = useAdminI18n();
  const [name, setName] = useState('');
  const list = useQuery({ queryKey: ['admin', 'brands'], queryFn: async () => { const { data, error } = await supabase.from('brands').select('*').order('name'); if (error !== null) { throw new Error(error.message); } return data; } });
  const add = useMutation({ mutationFn: async () => { if (name.trim().length < 2) { throw new Error(t('Enter a brand name')); } const { error } = await supabase.from('brands').insert({ name: name.trim() }); if (error !== null) { throw new Error(error.message); } }, onSuccess: async () => { setName(''); await client.invalidateQueries({ queryKey: ['admin', 'brands'] }); } });
  return (
    <>
      <PageHeader title={t('Brands')} description={t('Brands are also created automatically when a product is published.')} />
      <Panel className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2"><input className={inputClass} placeholder={t('Brand name')} aria-label={t('Brand name')} value={name} onChange={(event) => { setName(event.target.value); }} /><button type="button" className={buttonClass} onClick={() => { add.mutate(); }}>{t('Add brand')}</button>{add.isError ? <p className="text-sm text-red-700">{errorMessage(add.error)}</p> : null}</Panel>
      <Panel><div className="flex flex-wrap gap-2">{list.data?.map((brand) => <span key={brand.id} className="rounded-md border border-slate-200 px-3 py-1 text-sm">{brand.name}</span>)}{list.data?.length === 0 ? <p className="text-sm text-slate-500">{t('No brands yet.')}</p> : null}</div></Panel>
    </>
  );
}
