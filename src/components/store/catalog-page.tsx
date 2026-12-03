import type { ReactElement } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { catalogQuery, catalogSearchQuery } from '@/lib/catalog.functions';
import { copy, discoverySchema, parseBrands, toggleBrand, pageCount, CATALOG_PAGE_SIZE } from '@/lib/store';
import type { Locale, Discovery } from '@/lib/store';
import { ProductCard } from './product-card';

export function CatalogPage({ locale, search }: { locale: Locale; search: Discovery }): ReactElement {
  const { data } = useSuspenseQuery(catalogQuery);
  const results = useSuspenseQuery(catalogSearchQuery(locale, search));
  const text = copy[locale]; const navigate = useNavigate();
  const category = data.categories.find((item) => item.slug === search.category);
  const roots = data.categories.filter((item) => item.parentId === null);
  const selectedBrands = parseBrands(search.brand);
  const total = results.data.total; const pages = pageCount(total, CATALOG_PAGE_SIZE); const items = results.data.items;
  function update(next: Partial<Discovery>): void { void navigate({ to: '/$locale/products', params: { locale }, search: { ...search, page: 1, ...next } }); }
  return <div className="cet-container"><div className="cet-breadcrumb"><Link to="/$locale" params={{ locale }}>{text.home}</Link><ChevronRight size={12} /><span>{text.products}</span></div><h1 className="cet-page-title">{search.q.length > 0 ? `“${search.q}”` : category?.names[locale] ?? text.products}</h1><div className="cet-catalog"><aside>
    <div className="cet-filter-group"><h3>{text.categories}</h3><label><input type="radio" name="category" checked={search.category === ''} onChange={() => { update({ category: '' }); }} />{text.products}</label>{roots.map((item) => <div key={item.id}><label><input type="radio" name="category" checked={search.category === item.slug} onChange={() => { update({ category: item.slug }); }} />{item.names[locale]}</label>{data.categories.filter((child) => child.parentId === item.id).map((child) => <label key={child.id} className="pl-5"><input type="radio" name="category" checked={search.category === child.slug} onChange={() => { update({ category: child.slug }); }} />{child.names[locale]}</label>)}</div>)}</div>
    {(results.data.brands.length) > 0 ? <div className="cet-filter-group"><h3>{text.brand}</h3>{results.data.brands.map((item) => <label key={item.name}><input type="checkbox" checked={selectedBrands.includes(item.name)} onChange={() => { update({ brand: toggleBrand(search.brand, item.name) }); }} />{item.name} <span className="text-muted-foreground">({item.count})</span></label>)}</div> : null}
    <div className="cet-filter-group"><h3>{text.price} · ₾</h3><div className="cet-form-row"><label className="cet-field"><input type="number" aria-label={`${text.price} minimum`} min="0" value={search.min === 0 ? '' : search.min} placeholder="0" onChange={(event) => { update({ min: Math.max(0, Number(event.target.value)) }); }} /></label><label className="cet-field"><input type="number" aria-label={`${text.price} maximum`} min="0" value={search.max === 0 ? '' : search.max} placeholder={text.any} onChange={(event) => { update({ max: Math.max(0, Number(event.target.value)) }); }} /></label></div></div>
    <div className="cet-filter-group"><h3>{text.specs}</h3><label className="cet-field"><input aria-label={text.specs} defaultValue={search.spec} placeholder={text.specPlaceholder} onKeyDown={(event) => { if (event.key === 'Enter') { update({ spec: event.currentTarget.value }); } }} onBlur={(event) => { if (event.currentTarget.value !== search.spec) { update({ spec: event.currentTarget.value }); } }} /></label></div>
    <div className="cet-filter-group"><label><input type="checkbox" checked={search.offers} onChange={(event) => { update({ offers: event.target.checked }); }} />{text.offers}</label><label><input type="checkbox" checked={search.available} onChange={(event) => { update({ available: event.target.checked }); }} />{text.onlyAvailable}</label></div>
    <Button variant="ghost" onClick={() => { update(discoverySchema.parse({})); }}>{text.clear}</Button></aside>
    <div><div className="cet-catalog-toolbar"><span>{total} {text.results}</span><label>{text.sort} <select aria-label={text.sort} value={search.sort} onChange={(event) => { update({ sort: discoverySchema.shape.sort.parse(event.target.value) }); }}><option value="featured">{text.recommended}</option><option value="price-low">{text.low}</option><option value="price-high">{text.high}</option><option value="name">{text.alphabet}</option></select></label></div>
    {items.length === 0 ? <div className="cet-empty"><h2>{text.empty}</h2><Button variant="outline" onClick={() => { update(discoverySchema.parse({})); }}>{text.clear}</Button></div> : <div className={results.isFetching ? 'cet-product-grid opacity-60' : 'cet-product-grid'} aria-busy={results.isFetching}>{items.map((product) => <ProductCard key={product.id} product={product} locale={locale} />)}</div>}
    {pages > 1 ? <nav className="mt-8 flex items-center justify-center gap-3" aria-label={text.pageLabel}><Button variant="outline" disabled={search.page <= 1} onClick={() => { update({ page: search.page - 1 }); }}>{text.previous}</Button><span className="text-sm">{text.pageLabel} {Math.min(search.page, pages)} / {pages}</span><Button variant="outline" disabled={search.page >= pages} onClick={() => { update({ page: search.page + 1 }); }}>{text.next}</Button></nav> : null}
    </div></div></div>;
}
