import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck, PackageCheck, Headset } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { catalogQuery } from '@/lib/catalog.functions';
import { copy } from '@/lib/store';
import type { Locale } from '@/lib/store';
import editorial from '@/assets/editorial.asset.json';
import laptop from '@/assets/laptop.asset.json';
import { CategoryIcon } from './store-shell';
import { ProductCard } from './product-card';

export function HomePage({ locale }: { locale: Locale }): ReactElement {
  const { data } = useSuspenseQuery(catalogQuery); const text = copy[locale]; const hero = data.hero[locale];
  return <div className="cet-container">
    <section className="cet-hero"><img src={editorial.url} alt="" fetchPriority="high" /><div className="cet-hero-copy"><div className="cet-eyebrow">CET EDIT — 2026</div><h1>{hero.title}</h1><p>{hero.description}</p><Button asChild size="lg"><Link to="/$locale/products" params={{ locale }}>{text.discover}<ArrowRight /></Link></Button></div><div className="cet-hero-foot"><span>{hero.eyebrow}</span><div className="cet-hero-progress"><i /><i /><i /></div></div></section>
    <div className="cet-benefits"><div className="cet-benefit"><ShieldCheck /><span>{text.quality}</span></div><div className="cet-benefit"><PackageCheck /><span>{text.selection}</span></div><div className="cet-benefit"><Headset /><span>{text.support}</span></div></div>
    <section className="cet-section"><div className="cet-section-heading"><h2>{text.categories}</h2><Link to="/$locale/products" params={{ locale }}>{text.seeAll}<ArrowRight size={15} /></Link></div><div className="cet-category-grid">{data.categories.slice(0, 6).map((category) => <Link key={category.id} to="/$locale/products" params={{ locale }} search={{ category: category.slug }} className="cet-category-tile"><CategoryIcon name={category.icon} /><span>{category.names[locale]}</span></Link>)}</div></section>
    <section className="cet-section"><div className="cet-section-heading"><div><p className="cet-eyebrow">{text.selected}</p><h2>{text.featured}</h2></div><Link to="/$locale/products" params={{ locale }}>{text.seeAll}<ArrowRight size={15} /></Link></div><div className="cet-product-grid">{data.products.filter((product) => product.featured).map((product) => <ProductCard key={product.id} product={product} locale={locale} />)}</div></section>
    <section className="cet-business"><div><p className="cet-eyebrow">CET BUSINESS</p><h2>{text.companyTitle}</h2><p>{text.companyText}</p><Button asChild variant="outline"><Link to="/$locale/business" params={{ locale }}>{text.companyCta}<ArrowRight /></Link></Button></div><img src={laptop.url} alt="MacBook Pro" loading="lazy" /></section>
    <div className="cet-brands"><span>Apple</span><span>SAMSUNG</span><span>SONY</span><span>BOSCH</span><span>dyson</span><span>LG</span></div>
  </div>;
}
