import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Star, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { resizeImage } from '@/lib/image-resize';

const maxImages = 20;

export function ProductGallery({ productId, legacyUrl, title }: Readonly<{ productId: string; legacyUrl: string; title: string }>): ReactNode {
  const { t, errorMessage } = useAdminI18n();
  const client = useQueryClient();
  const key = ['admin', 'product-images', productId];
  const images = useQuery({ queryKey: key, queryFn: async () => {
    const { data, error } = await supabase.from('product_images').select('id,position,is_primary,source,width,height').eq('product_id', productId).order('position').order('created_at');
    if (error !== null) { throw new Error(error.message); }
    return data;
  } });
  const refresh = async (): Promise<void> => { await client.invalidateQueries({ queryKey: ['admin'] }); };
  const upload = useMutation({ mutationFn: async (files: ReadonlyArray<File>) => {
    const existing = images.data?.length ?? 0;
    if (existing + files.length > maxImages) { throw new Error(t('A product can have at most {n} images', { n: maxImages })); }
    const { data: auth } = await supabase.auth.getUser();
    await files.reduce<Promise<void>>(async (previous, file, index) => {
      await previous;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { throw new Error(t('Only JPEG, PNG or WebP images can be uploaded')); }
      const full = await resizeImage(file, 1600);
      const thumb = await resizeImage(file, 480, 0.8);
      const base = `products/${productId}/${crypto.randomUUID()}`;
      const a = await supabase.storage.from('product-images').upload(`${base}.webp`, full.blob, { contentType: 'image/webp' });
      if (a.error !== null) { throw new Error(a.error.message); }
      const b = await supabase.storage.from('product-images').upload(`${base}-thumb.webp`, thumb.blob, { contentType: 'image/webp' });
      if (b.error !== null) { throw new Error(b.error.message); }
      const row = await supabase.from('product_images').insert({ product_id: productId, storage_path: `${base}.webp`, thumb_path: `${base}-thumb.webp`, width: full.width, height: full.height, position: existing + index, source: 'upload', created_by: auth.user?.id ?? null });
      if (row.error !== null) { throw new Error(row.error.message); }
    }, Promise.resolve());
  }, onSettled: refresh });
  const makePrimary = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.rpc('set_primary_product_image', { _image: id }); if (error !== null) { throw new Error(error.message); } }, onSettled: refresh });
  const move = useMutation({ mutationFn: async ({ index, delta }: Readonly<{ index: number; delta: number }>) => {
    const ids = (images.data ?? []).map((image) => image.id);
    const target = index + delta;
    const a = ids[index]; const b = ids[target];
    if (a === undefined || b === undefined) { return; }
    ids[index] = b; ids[target] = a;
    const { error } = await supabase.rpc('reorder_product_images', { _product: productId, _ids: ids });
    if (error !== null) { throw new Error(error.message); }
  }, onSettled: refresh });
  const remove = useMutation({ mutationFn: async (id: string) => {
    const { data, error } = await supabase.from('product_images').delete().eq('id', id).select('storage_path,thumb_path').single();
    if (error !== null) { throw new Error(error.message); }
    await supabase.storage.from('product-images').remove([data.storage_path, data.thumb_path]);
  }, onSettled: refresh });
  const failure = upload.error ?? makePrimary.error ?? move.error ?? remove.error;
  const list = images.data ?? [];
  return (
    <div>
      {list.length === 0 && legacyUrl !== '' ? <img src={legacyUrl} alt={title} className="mb-3 h-40 w-full rounded-md bg-slate-50 object-contain" /> : null}
      {list.length === 0 && legacyUrl === '' ? <div className="mb-3 grid h-32 place-items-center rounded-md bg-slate-100 text-xs text-slate-500">{t('No image')}</div> : null}
      <ul className="grid grid-cols-2 gap-2">
        {list.map((image, index) => (
          <li key={image.id} className={`relative rounded-md border p-1 ${image.is_primary ? 'border-[#0f172a]' : 'border-slate-200'}`}>
            <img src={`/api/public/images/${image.id}?size=thumb`} alt={`${title} ${index + 1}`} loading="lazy" width={240} height={240} className="aspect-square w-full rounded bg-slate-50 object-contain" />
            {image.is_primary ? <span className="absolute left-1 top-1 rounded bg-[#0f172a] px-1.5 py-0.5 text-[10px] font-semibold text-white">{t('Main image')}</span> : null}
            <div className="mt-1 flex justify-between gap-1">
              <button type="button" aria-label={t('Make main image')} title={t('Make main image')} disabled={image.is_primary} onClick={() => { makePrimary.mutate(image.id); }} className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"><Star size={14} /></button>
              <button type="button" aria-label={t('Move earlier')} title={t('Move earlier')} disabled={index === 0} onClick={() => { move.mutate({ index, delta: -1 }); }} className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"><ArrowUp size={14} /></button>
              <button type="button" aria-label={t('Move later')} title={t('Move later')} disabled={index === list.length - 1} onClick={() => { move.mutate({ index, delta: 1 }); }} className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"><ArrowDown size={14} /></button>
              <button type="button" aria-label={t('Delete image')} title={t('Delete image')} onClick={() => { if (window.confirm(t('Delete this image?'))) { remove.mutate(image.id); } }} className="rounded p-1 text-red-600 hover:bg-red-50"><Trash2 size={14} /></button>
            </div>
          </li>
        ))}
      </ul>
      <label className="mt-3 block text-xs font-medium">{t('Add images')}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="mt-1 block text-xs" disabled={upload.isPending} onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ''; if (files.length > 0) { upload.mutate(files); } }} />
      </label>
      {upload.isPending ? <p className="mt-1 text-xs text-slate-500">{t('Optimising and uploading…')}</p> : null}
      {failure === null ? null : <p role="alert" className="mt-1 text-xs text-red-600">{errorMessage(failure)}</p>}
      <p className="mt-1 text-[11px] text-slate-500">{t('Photos are optimised automatically and get a permanent address. Changes reach the store when you publish again.')}</p>
    </div>
  );
}
