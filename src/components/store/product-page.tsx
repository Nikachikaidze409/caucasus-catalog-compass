import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ChevronRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { catalogQuery } from '@/lib/catalog.functions';
import { copy, formatPrice, productTitle, productDescription } from '@/lib/store';
import type { Locale } from '@/lib/store';

export function ProductPage({ locale, slug }: { locale: Locale; slug: string }): ReactElement {
  const { data } = useSuspenseQuery(catalogQuery); const product = data.products.find((item) => item.slug === slug); const text = copy[locale];
  if (product === undefined) { return <div className="cet-container cet-empty"><h1>{text.empty}</h1><Button asChild variant="outline"><Link to="/$locale/products" params={{ locale }}>{text.back}</Link></Button></div>; }
  return <div className="cet-container"><div className="cet-breadcrumb"><Link to="/$locale" params={{ locale }}>{text.home}</Link><ChevronRight size={12} /><Link to="/$locale/products" params={{ locale }}>{text.products}</Link><ChevronRight size={12} /><span>{productTitle(product, locale)}</span></div><section className="cet-detail"><img className="cet-detail-image" src={product.image} alt={productTitle(product, locale)} /><div><p className="cet-eyebrow">{product.brand}</p><h1>{productTitle(product, locale)}</h1><p className="text-xs text-muted-foreground">SKU: {product.sku}</p><div className="cet-detail-price">{formatPrice(product.price, locale)}</div>{product.preview ? <div className="cet-preview-notice">{text.previewDetail}</div> : null}<h2 className="text-sm font-semibold">{text.description}</h2><p className="cet-detail-description">{productDescription(product, locale)}</p><Button asChild variant="outline"><Link to="/$locale/products" params={{ locale }}><ArrowLeft />{text.products}</Link></Button></div></section></div>;
}
