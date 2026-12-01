import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';
import type { Database } from '@/integrations/supabase/types';
import { heroSchema, localizedSchema } from './store';
import type { Category, Product } from './store';

export const getCatalog = createServerFn({ method: 'GET' }).handler(async () => {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (url === undefined || key === undefined) { throw new Error('Catalog is unavailable'); }
  const client = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const headers = new Headers(init?.headers); if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) { headers.delete('Authorization'); } headers.set('apikey', key); return fetch(input, { ...init, headers }); } } });
  const [productsResult, categoriesResult, heroResult] = await Promise.all([
    client.from('store_products').select('id,slug,sku,model,price,previous_price,image_url,available,featured,is_preview,brands(name),categories(slug),product_translations(locale,title,description)').eq('status','published').order('created_at').limit(100),
    client.from('categories').select('id,slug,names,icon').eq('active',true).order('position'),
    client.from('website_settings').select('value').eq('key','hero').single()
  ]);
  if (productsResult.error !== null || categoriesResult.error !== null || heroResult.error !== null) { throw new Error('Catalog could not be loaded'); }
  const products: Array<Product> = productsResult.data.map((row) => ({ id: row.id, slug: row.slug, sku: row.sku, model: row.model, price: row.price, previousPrice: row.previous_price, image: row.image_url, available: row.available, featured: row.featured, preview: row.is_preview, brand: row.brands.name, category: row.categories.slug, translations: row.product_translations }));
  const categories: Array<Category> = categoriesResult.data.map((row) => ({ id: row.id, slug: row.slug, icon: row.icon, names: localizedSchema.parse(row.names) }));
  return { products, categories, hero: heroSchema.parse(heroResult.data.value) };
});
export const catalogQuery = queryOptions({ queryKey: ['cet-public-catalog'], queryFn: () => getCatalog(), staleTime: 60_000 });
