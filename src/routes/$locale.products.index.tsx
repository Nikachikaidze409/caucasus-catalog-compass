import { createFileRoute } from '@tanstack/react-router';
import { CatalogPage } from '@/components/store/catalog-page';
import { localeSchema, discoverySchema, copy } from '@/lib/store';
export const Route = createFileRoute('/$locale/products/')({ validateSearch: discoverySchema, head: ({ params }) => { const text = copy[localeSchema.parse(params.locale)]; const title = `${text.products} | CET`; return { meta: [{ title }, { name: 'description', content: text.footer }, { property: 'og:title', content: title }, { property: 'og:description', content: text.footer }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }; }, component: Products });
function Products() { return <CatalogPage locale={localeSchema.parse(Route.useParams().locale)} search={Route.useSearch()} />; }
