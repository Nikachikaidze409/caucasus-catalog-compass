import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { copy, formatPrice, productTitle } from '@/lib/store';
import type { Locale, Product } from '@/lib/store';
import { thumbnailUrl } from '@/lib/image-resize';

export function ProductCard({ product, locale }: { product: Product; locale: Locale }): ReactElement {
  const discount = product.previousPrice !== null && product.previousPrice > product.price ? Math.round((1 - product.price / product.previousPrice) * 100) : 0;
  return <article className="cet-product"><Link to="/$locale/products/$slug" params={{ locale, slug: product.slug }} className="cet-product-media">{discount > 0 ? <span className="cet-discount">−{discount}%</span> : null}<img src={thumbnailUrl(product.image)} alt={productTitle(product, locale)} loading="lazy" /></Link><p className="cet-product-brand">{product.brand}</p><h3><Link to="/$locale/products/$slug" params={{ locale, slug: product.slug }}>{productTitle(product, locale)}</Link></h3><p className="cet-product-stock"><Check size={11} />{product.available ? copy[locale].available : copy[locale].unavailable}</p><div className="cet-product-bottom"><div><span className="cet-product-price">{formatPrice(product.price, locale)}</span>{product.previousPrice === null ? null : <del>{formatPrice(product.previousPrice, locale)}</del>}</div><Button asChild variant="outline" size="icon"><Link to="/$locale/products/$slug" params={{ locale, slug: product.slug }} aria-label={`${copy[locale].shop}: ${productTitle(product, locale)}`} title={copy[locale].shop}><ArrowUpRight /></Link></Button></div></article>;
}
