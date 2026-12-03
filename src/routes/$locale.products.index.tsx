import { createFileRoute } from '@tanstack/react-router';
import { CatalogPage } from '@/components/store/catalog-page';
import { catalogSearchQuery } from '@/lib/catalog.functions';
import { localeSchema, discoverySchema, copy } from '@/lib/store';
export const Route = createFileRoute('/$locale/products/')({ validateSearch: discoverySchema, loaderDeps: ({ search }) => ({ search }), loader: async ({ context, params, deps }) => { const locale = localeSchema.safeParse(params.locale); if (locale.success) { await context.queryClient.ensureQueryData(catalogSearchQuery(locale.data, deps.search)); } }, head: ({ params }) => { const text = copy[localeSchema.parse(params.locale)]; const title = `${text.products} | CET`; return { meta: [{ title }, { name: 'description', content: text.footer }, { property: 'og:title', content: title }, { property: 'og:description', content: text.footer }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }; }, errorComponent: RouteError, notFoundComponent: RouteError, component: Products });
function RouteError() { return <div className="cet-container cet-empty"><h1>CET</h1><p className="cet-detail-description">The page could not be loaded. Please try again.</p></div>; }
function Products() { return <CatalogPage locale={localeSchema.parse(Route.useParams().locale)} search={Route.useSearch()} />; }
