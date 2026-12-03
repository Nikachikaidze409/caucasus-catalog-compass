import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { PageHeader, Panel, ghostButtonClass, inputClass } from '@/components/admin/admin-shell';
import { translationsSchema } from '@/lib/admin-data';

export const Route = createFileRoute('/admin/products/')({ component: Products });
const PAGE = 50;

function Products(): React.ReactNode {
  const { t, status: statusText, money, num } = useAdminI18n();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(0);
  const list = useQuery({ queryKey: ['admin', 'products', search, status, page], queryFn: async () => {
    let query = supabase.from('products').select('id,title,brand,model,status,retail_price,image_url,translations,category_id,updated_at', { count: 'exact' });
    if (status !== 'all') { query = query.eq('status', status); }
    if (search.trim() !== '') { const term = search.trim().replaceAll(/[%,()]/gu, ' '); query = query.or(`title.ilike.%${term}%,model.ilike.%${term}%,brand.ilike.%${term}%`); }
    const { data, error, count } = await query.order('updated_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (error !== null) { throw new Error(error.message); }
    return { rows: data, count: count ?? 0 };
  } });
  const total = list.data?.count ?? 0;
  return (
    <>
      <PageHeader title={t('Products')} description={t('CET master products. Publishing copies only customer-safe fields to the store.')} />
      <Panel className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_200px]">
        <input className={inputClass} placeholder={t('Search title, brand or model…')} aria-label={t('Search title, brand or model…')} value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} />
        <select className={inputClass} value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }}><option value="all">{t('All statuses')}</option>{['draft', 'published', 'archived'].map((code) => <option key={code} value={code}>{statusText(code)}</option>)}</select>
      </Panel>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3">{t('Product')}</th><th className="p-3">{t('Selling price')}</th><th className="p-3">{t('Image')}</th><th className="p-3">{t('Translations')}</th><th className="p-3">{t('Category')}</th><th className="p-3">{t('Status')}</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {list.data?.rows.map((row) => { const tr = translationsSchema.parse(row.translations); return (
              <tr key={row.id}>
                <td className="p-3"><Link to="/admin/products/$productId" params={{ productId: row.id }} className="font-medium hover:underline">{row.title}</Link><p className="text-xs text-slate-500">{row.brand} · {row.model}</p></td>
                <td className="p-3 tabular-nums">{row.retail_price === null ? <span className="text-amber-700">{t('Not set')}</span> : money(row.retail_price)}</td>
                <td className="p-3">{row.image_url === '' ? <span className="text-amber-700">{t('Missing')}</span> : t('Yes')}</td>
                <td className="p-3 text-xs">{(['ka', 'en', 'ru'] as const).map((loc) => <span key={loc} className={`mr-1 rounded px-1.5 py-0.5 ${tr[loc].approved ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>{loc.toUpperCase()}</span>)}</td>
                <td className="p-3 text-xs">{row.category_id === null ? <span className="text-amber-700">{t('None')}</span> : t('Assigned')}</td>
                <td className="p-3">{statusText(row.status)}</td>
              </tr>
            ); })}
            {list.data?.rows.length === 0 ? <tr><td colSpan={6} className="p-6 text-center text-slate-500">{t('No products yet. Approved imports create draft master products here.')}</td></tr> : null}
          </tbody>
        </table>
      </Panel>
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>{t('{n} products', { n: num(total) })}</span><span className="flex gap-2"><button type="button" className={ghostButtonClass} disabled={page === 0} onClick={() => { setPage(page - 1); }}>{t('Previous')}</button><button type="button" className={ghostButtonClass} disabled={(page + 1) * PAGE >= total} onClick={() => { setPage(page + 1); }}>{t('Next')}</button></span></div>
    </>
  );
}
