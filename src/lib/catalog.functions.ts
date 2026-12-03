import { createServerFn } from '@tanstack/react-start';
import { queryOptions } from '@tanstack/react-query';
import { notFound } from '@tanstack/react-router';
import { z } from 'zod';
import { publicCatalogClient } from './catalog.server';
import { heroSchema, localizedSchema, localeSchema, discoverySchema, parseBrands, catalogPageSchema, gallerySchema, CATALOG_PAGE_SIZE } from './store';
import type { Json } from '@/integrations/supabase/types';
import type { Category, GalleryImage, Product, Discovery, Locale, CatalogPage } from './store';

const productSelect = 'id,slug,sku,model,price,previous_price,image_url,available,featured,is_preview,specs,gallery,brands(name),categories(slug),product_translations(locale,title,description)';

export const getCatalog = createServerFn({ method: 'GET' }).handler(async () => {
  const client = publicCatalogClient();
  const [productsResult, categoriesResult, heroResult] = await Promise.all([
    client.from('store_products').select(productSelect).eq('status', 'published').eq('featured', true).order('created_at').limit(12),
    client.from('categories').select('id,slug,names,icon,parent_id').eq('active', true).order('position'),
    client.from('website_settings').select('value').eq('key', 'hero').single()
  ]);
  if (productsResult.error !== null || categoriesResult.error !== null || heroResult.error !== null) { throw new Error('Catalog could not be loaded'); }
  const products: Array<Product> = productsResult.data.map((row) => ({ id: row.id, slug: row.slug, sku: row.sku, model: row.model, price: row.price, previousPrice: row.previous_price, image: row.image_url, available: row.available, featured: row.featured, preview: row.is_preview, specs: row.specs, brand: row.brands.name, category: row.categories.slug, translations: row.product_translations, gallery: parseGallery(row.gallery) }));
  const categories: Array<Category> = categoriesResult.data.map((row) => ({ id: row.id, slug: row.slug, icon: row.icon, parentId: row.parent_id, names: localizedSchema.parse(row.names) }));
  return { products, categories, hero: heroSchema.parse(heroResult.data.value) };
});
export const catalogQuery = queryOptions({ queryKey: ['cet-public-catalog'], queryFn: () => getCatalog(), staleTime: 60_000 });

const searchInput = z.object({ locale: localeSchema, search: discoverySchema, pageSize: z.number().int().min(1).max(96).default(CATALOG_PAGE_SIZE) });
export const searchCatalog = createServerFn({ method: 'GET' }).validator(searchInput).handler(async ({ data }): Promise<CatalogPage> => {
  const search = { ...data.search, q: data.search.q.slice(0, 200), spec: data.search.spec.slice(0, 120), page: Math.min(Math.max(1, Math.trunc(data.search.page)), 10_000) };
  const result = await publicCatalogClient().rpc('search_catalog', { _locale: data.locale, _q: search.q, _category: search.category, _brands: parseBrands(search.brand), _min: search.min, _max: search.max, _offers: search.offers, _available: search.available, _spec: search.spec, _sort: search.sort, _page: search.page, _page_size: data.pageSize });
  if (result.error !== null) { throw new Error('Catalog could not be loaded'); }
  return catalogPageSchema.parse(result.data);
});
function buildSearchQuery(locale: Locale, search: Discovery, pageSize: number) {
  return queryOptions({ queryKey: ['cet-catalog-search', locale, search, pageSize], queryFn: () => searchCatalog({ data: { locale, search, pageSize } }), staleTime: 30_000 });
}

export const getProductBySlug = createServerFn({ method: 'GET' }).validator(z.object({ slug: z.string().min(1).max(200) })).handler(async ({ data }): Promise<Product> => {
  const result = await publicCatalogClient().from('store_products').select(productSelect).eq('status', 'published').eq('slug', data.slug).maybeSingle();
  if (result.error !== null) { throw new Error('Product could not be loaded'); }
  const row = result.data;
  if (row === null) { throw notFound(); }
  return { id: row.id, slug: row.slug, sku: row.sku, model: row.model, price: row.price, previousPrice: row.previous_price, image: row.image_url, available: row.available, featured: row.featured, preview: row.is_preview, specs: row.specs, brand: row.brands.name, category: row.categories.slug, translations: row.product_translations, gallery: parseGallery(row.gallery) };
});
function buildProductQuery(slug: string) {
  return queryOptions({ queryKey: ['cet-product', slug], queryFn: () => getProductBySlug({ data: { slug } }), staleTime: 60_000 });
}
export function catalogSearchQuery(locale: Locale, search: Discovery, pageSize: number = CATALOG_PAGE_SIZE): ReturnType<typeof buildSearchQuery> { return buildSearchQuery(locale, search, pageSize); }
export function productQuery(slug: string): ReturnType<typeof buildProductQuery> { return buildProductQuery(slug); }

function parseGallery(value: Json): Array<GalleryImage> { const parsed = gallerySchema.safeParse(value); return parsed.success ? parsed.data : []; }
