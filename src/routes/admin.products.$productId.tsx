import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { PageHeader, Panel, buttonClass, errorText, ghostButtonClass, inputClass } from '@/components/admin/admin-shell';
import { loadRates, translationsSchema } from '@/lib/admin-data';
import type { Translations } from '@/lib/admin-data';
import type { Tables } from '@/integrations/supabase/types';
import { computePricing, suggestRetailPrice } from '@/lib/pricing';

export const Route = createFileRoute('/admin/products/$productId')({ component: ProductEditor });

interface Draft { title: string; specs: string; category_id: string; retail_price: string; promo_price: string; corporate_price: string; additional_costs: string; preferred_supplier_id: string; image_url: string; translations: Translations }
const locales = [['ka', 'Georgian'], ['en', 'English'], ['ru', 'Russian']] as const;
const lockable: ReadonlyArray<readonly [keyof Draft, string]> = [['title', 'title'], ['specs', 'specs'], ['category_id', 'category'], ['retail_price', 'retail_price'], ['promo_price', 'promo_price'], ['image_url', 'image'], ['translations', 'translations']];
function toDraft(p: Readonly<Tables<'products'>>): Draft { return { title: p.title, specs: p.specs, category_id: p.category_id ?? '', retail_price: p.retail_price === null ? '' : String(p.retail_price), promo_price: p.promo_price === null ? '' : String(p.promo_price), corporate_price: p.corporate_price === null ? '' : String(p.corporate_price), additional_costs: String(p.additional_costs), preferred_supplier_id: p.preferred_supplier_id ?? '', image_url: p.image_url, translations: translationsSchema.parse(p.translations) }; }
function num(value: string): number | null { return value.trim() === '' ? null : Number(value); }

function ProductEditor(): React.ReactNode {
  const { productId } = Route.useParams();
  const client = useQueryClient();
  const product = useQuery({ queryKey: ['admin', 'product', productId], queryFn: async () => { const { data, error } = await supabase.from('products').select('*').eq('id', productId).single(); if (error !== null) { throw new Error(error.message); } return data; } });
  const offers = useQuery({ queryKey: ['admin', 'product-offers', productId], queryFn: async () => { const { data, error } = await supabase.from('supplier_products').select('id,supplier_id,name,purchase_price,promo_price,currency,stock,updated_at,missing_since,source_url,suppliers(legal_name,payment_terms,delivery_terms)').eq('master_product_id', productId); if (error !== null) { throw new Error(error.message); } return data; } });
  const locks = useQuery({ queryKey: ['admin', 'locks', productId], queryFn: async () => { const { data, error } = await supabase.from('field_ownership').select('*').eq('product_id', productId); if (error !== null) { throw new Error(error.message); } return data; } });
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: async () => { const { data, error } = await supabase.from('categories').select('id,slug,names,parent_id').order('position'); if (error !== null) { throw new Error(error.message); } return data; } });
  const rates = useQuery({ queryKey: ['admin', 'rates'], queryFn: loadRates });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [target, setTarget] = useState('20');
  useEffect(() => { if (product.data !== undefined) { setDraft(toDraft(product.data)); } }, [product.data]);
  const invalidate = async (): Promise<void> => { await client.invalidateQueries({ queryKey: ['admin'] }); };

  const save = useMutation({ mutationFn: async () => {
    const p = product.data;
    if (draft === null || p === undefined) { return; }
    const update = { title: draft.title.trim(), specs: draft.specs, category_id: draft.category_id === '' ? null : draft.category_id, retail_price: num(draft.retail_price), promo_price: num(draft.promo_price), corporate_price: num(draft.corporate_price), additional_costs: num(draft.additional_costs) ?? 0, preferred_supplier_id: draft.preferred_supplier_id === '' ? null : draft.preferred_supplier_id, image_url: draft.image_url, translations: draft.translations, updated_at: new Date().toISOString() };
    if (update.title === '') { throw new Error('Title is required'); }
    if (update.retail_price !== null && update.retail_price <= 0) { throw new Error('Selling price must be positive'); }
    const { error } = await supabase.from('products').update(update).eq('id', productId);
    if (error !== null) { throw new Error(error.message); }
    const before = toDraft(p);
    const { data: auth } = await supabase.auth.getUser();
    const changed = lockable.flatMap(([key, field]) => (JSON.stringify(before[key]) === JSON.stringify(draft[key]) ? [] : [{ product_id: productId, field, owner: 'manual', locked: true, source: 'administrator', updated_by: auth.user?.id ?? null, updated_at: new Date().toISOString() }]));
    if (changed.length > 0) { const result = await supabase.from('field_ownership').upsert(changed, { onConflict: 'product_id,field' }); if (result.error !== null) { throw new Error(result.error.message); } }
  }, onSuccess: invalidate });
  const unlock = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from('field_ownership').update({ locked: false, owner: 'supplier' }).eq('id', id); if (error !== null) { throw new Error(error.message); } }, onSuccess: invalidate });
  const publish = useMutation({ mutationFn: async (on: boolean) => { const { error } = on ? await supabase.rpc('publish_master_product', { _product: productId }) : await supabase.rpc('unpublish_master_product', { _product: productId }); if (error !== null) { throw new Error(error.message); } }, onSuccess: invalidate });
  const upload = useMutation({ mutationFn: async (file: File) => {
    const path = `${productId}/${crypto.randomUUID()}.${file.name.split('.').pop() ?? 'jpg'}`;
    const up = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type, upsert: false });
    if (up.error !== null) { throw new Error(up.error.message); }
    const signed = await supabase.storage.from('product-images').createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    if (signed.error !== null) { throw new Error(signed.error.message); }
    return signed.data.signedUrl;
  }, onSuccess: (url) => { if (draft !== null) { setDraft({ ...draft, image_url: url }); } } });

  if (draft === null || product.data === undefined) { return <p className="text-sm text-slate-500">Loading…</p>; }
  const rateOf = (currency: string): number => rates.data?.[currency] ?? 0;
  const preferred = offers.data?.find((offer) => offer.supplier_id === draft.preferred_supplier_id) ?? offers.data?.[0];
  const pricing = computePricing({ purchasePrice: preferred?.purchase_price ?? null, promoPurchasePrice: preferred?.promo_price ?? null, exchangeRate: rateOf(preferred?.currency ?? 'GEL'), additionalCosts: num(draft.additional_costs) ?? 0, retailPrice: num(draft.retail_price) });
  const suggestion = pricing.totalCost === null ? null : suggestRetailPrice(pricing.totalCost, Number(target));
  const lowest = Math.min(...(offers.data ?? []).map((offer) => ((offer.promo_price ?? offer.purchase_price ?? Infinity) * rateOf(offer.currency)) || Infinity));
  const set = (patch: Partial<Draft>): void => { setDraft({ ...draft, ...patch }); };
  const field = (label: string, key: 'title' | 'retail_price' | 'promo_price' | 'corporate_price' | 'additional_costs', type = 'text'): React.ReactNode => <label className="grid gap-1 text-xs font-medium text-slate-600">{label}<input className={inputClass} type={type} step="0.01" value={draft[key]} onChange={(event) => { set({ [key]: event.target.value }); }} /></label>;

  return (
    <>
      <PageHeader title={product.data.title} description={`${product.data.brand} · ${product.data.model} · ${product.data.status}`} actions={<><button type="button" className={buttonClass} disabled={save.isPending} onClick={() => { save.mutate(); }}>Save changes</button>{product.data.status === 'published' ? <button type="button" className={ghostButtonClass} onClick={() => { publish.mutate(false); }}>Unpublish</button> : <button type="button" className={ghostButtonClass} disabled={publish.isPending} onClick={() => { publish.mutate(true); }}>Publish to store</button>}</>} />
      {[save, publish, upload, unlock].map((mutation, index) => (mutation.isError ? <p key={index} className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{errorText(mutation.error)}</p> : null))}
      {save.isSuccess ? <p className="mb-3 text-sm text-emerald-700">Saved. Manually edited fields are now locked against supplier imports.</p> : null}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-4">
          <Panel>
            <h2 className="mb-3 font-semibold">Product</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {field('Internal title', 'title')}
              <label className="grid gap-1 text-xs font-medium text-slate-600">Category<select className={inputClass} value={draft.category_id} onChange={(event) => { set({ category_id: event.target.value }); }}><option value="">Choose…</option>{categories.data?.map((cat) => <option key={cat.id} value={cat.id}>{cat.parent_id === null ? '' : '— '}{z.object({ en: z.string() }).parse(cat.names).en}</option>)}</select></label>
            </div>
            <label className="mt-3 grid gap-1 text-xs font-medium text-slate-600">Technical specifications (from supplier — verify before publishing)<textarea className={`${inputClass} h-20 py-2`} value={draft.specs} onChange={(event) => { set({ specs: event.target.value }); }} /></label>
          </Panel>
          <Panel>
            <h2 className="mb-1 font-semibold">Translations</h2>
            <p className="mb-3 text-xs text-slate-500">Only approved languages are shown to customers. Georgian must be approved before publishing.</p>
            <div className="grid gap-3 lg:grid-cols-3">
              {locales.map(([loc, label]) => { const tr = draft.translations[loc]; const put = (patch: Partial<typeof tr>): void => { set({ translations: { ...draft.translations, [loc]: { ...tr, ...patch } } }); }; return (
                <div key={loc} className="grid content-start gap-2 rounded-md border border-slate-200 p-3">
                  <p className="text-xs font-bold uppercase">{label}</p>
                  <input className={inputClass} placeholder="Title" value={tr.title} onChange={(event) => { put({ title: event.target.value, approved: false }); }} />
                  <textarea className={`${inputClass} h-24 py-2`} placeholder="Description" value={tr.description} onChange={(event) => { put({ description: event.target.value, approved: false }); }} />
                  <input className={inputClass} placeholder="SEO title" value={tr.seo_title} onChange={(event) => { put({ seo_title: event.target.value }); }} />
                  <input className={inputClass} placeholder="SEO description" value={tr.seo_description} onChange={(event) => { put({ seo_description: event.target.value }); }} />
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={tr.approved} disabled={tr.title.trim() === ''} onChange={(event) => { put({ approved: event.target.checked }); }} />Approved</label>
                </div>
              ); })}
            </div>
          </Panel>
          <Panel className="overflow-x-auto">
            <h2 className="mb-3 font-semibold">Supplier offers (private)</h2>
            <table className="w-full min-w-[720px] text-xs">
              <thead className="text-left uppercase text-slate-500"><tr><th className="py-2">Supplier</th><th>Purchase</th><th>Promo</th><th>Cost in GEL</th><th>Stock</th><th>Terms</th><th>Updated</th><th>Potential profit</th><th>Preferred</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {offers.data?.map((offer) => { const cost = (offer.promo_price ?? offer.purchase_price ?? 0) * rateOf(offer.currency); const retail = num(draft.retail_price); return (
                  <tr key={offer.id} className={cost === lowest ? 'bg-emerald-50' : ''}>
                    <td className="py-2 font-medium">{offer.suppliers.legal_name}{offer.missing_since === null ? '' : ' (not in latest file)'}</td>
                    <td>{offer.purchase_price} {offer.currency}</td><td>{offer.promo_price ?? '—'}</td><td className="font-semibold">{cost.toFixed(2)}{cost === lowest ? ' · lowest' : ''}</td><td>{offer.stock}</td>
                    <td>{offer.suppliers.payment_terms} {offer.suppliers.delivery_terms}</td><td>{new Date(offer.updated_at).toLocaleDateString('en-GB')}</td>
                    <td>{retail === null ? '—' : (retail - cost - (num(draft.additional_costs) ?? 0)).toFixed(2)}</td>
                    <td><input type="radio" name="preferred" checked={draft.preferred_supplier_id === offer.supplier_id} onChange={() => { set({ preferred_supplier_id: offer.supplier_id }); }} /></td>
                  </tr>
                ); })}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-500">The preferred supplier is chosen manually and is never shown to customers.</p>
          </Panel>
        </div>
        <div className="grid content-start gap-4">
          <Panel>
            <h2 className="mb-3 font-semibold">Image</h2>
            {draft.image_url === '' ? <div className="grid h-40 place-items-center rounded-md bg-slate-100 text-xs text-slate-500">No image</div> : <img src={draft.image_url} alt={draft.title} className="h-48 w-full rounded-md bg-slate-50 object-contain" />}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-3 text-xs" onChange={(event) => { const file = event.target.files?.[0]; if (file !== undefined) { upload.mutate(file); } }} />
            <p className="mt-1 text-[11px] text-slate-500">Upload a real product photograph. Stored in CET's own storage; save to apply.</p>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">Pricing</h2>
            <div className="grid gap-3">{field('Retail selling price (₾)', 'retail_price', 'number')}{field('Promotional selling price (₾)', 'promo_price', 'number')}{field('Corporate selling price (₾)', 'corporate_price', 'number')}{field('Additional costs (₾)', 'additional_costs', 'number')}</div>
            <dl className="mt-4 grid grid-cols-2 gap-y-1 text-sm">
              <dt className="text-slate-500">Purchase cost (GEL)</dt><dd className="text-right tabular-nums">{pricing.purchaseCostGel ?? '—'}</dd>
              <dt className="text-slate-500">Total acquisition cost</dt><dd className="text-right tabular-nums">{pricing.totalCost ?? '—'}</dd>
              <dt className="text-slate-500">Gross profit</dt><dd className="text-right tabular-nums">{pricing.grossProfit ?? '—'}</dd>
              <dt className="text-slate-500">Markup</dt><dd className="text-right tabular-nums">{pricing.markupPercent === null ? '—' : `${pricing.markupPercent}%`}</dd>
              <dt className="text-slate-500">Gross margin</dt><dd className="text-right tabular-nums">{pricing.marginPercent === null ? '—' : `${pricing.marginPercent}%`}</dd>
            </dl>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2"><label className="grid gap-1 text-xs font-medium text-slate-600">Target margin %<input className={inputClass} type="number" value={target} onChange={(event) => { setTarget(event.target.value); }} /></label><button type="button" className={ghostButtonClass} disabled={suggestion === null} onClick={() => { if (suggestion !== null) { set({ retail_price: String(suggestion) }); } }}>Use {suggestion ?? '—'} ₾</button></div>
            <p className="mt-2 text-[11px] text-slate-500">Suggestions never change the selling price until you save.</p>
          </Panel>
          <Panel>
            <h2 className="mb-2 font-semibold">Field protection</h2>
            {locks.data?.length === 0 ? <p className="text-xs text-slate-500">No manually locked fields.</p> : null}
            <ul className="grid gap-1 text-xs">{locks.data?.map((lock) => <li key={lock.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><span>{lock.locked ? '🔒' : '🔓'} {lock.field} · {lock.owner} · {new Date(lock.updated_at).toLocaleDateString('en-GB')}</span>{lock.locked ? <button type="button" className="text-sky-700 underline" onClick={() => { unlock.mutate(lock.id); }}>Unlock</button> : null}</li>)}</ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
