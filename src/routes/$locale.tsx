import { Link, createFileRoute, Outlet, notFound } from '@tanstack/react-router';
import { localeSchema } from '@/lib/store';
import { catalogQuery } from '@/lib/catalog.functions';
import { StoreShell } from '@/components/store/store-shell';

export const Route = createFileRoute('/$locale')({ beforeLoad: ({ params }) => { const result = localeSchema.safeParse(params.locale); if (!result.success) { throw notFound(); } }, loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery), errorComponent: RouteError, notFoundComponent: RouteNotFound, component: LocaleLayout });
function RouteError() { return <div className="cet-container cet-empty"><h1>CET</h1><p className="cet-detail-description">The page could not be loaded. Please try again.</p></div>; }
function RouteNotFound() { return <div className="cet-container cet-empty"><h1>404</h1><Link to="/" className="text-primary">CET</Link></div>; }
function LocaleLayout() { const { locale } = Route.useParams(); return <StoreShell locale={localeSchema.parse(locale)}><Outlet /></StoreShell>; }
