import { createFileRoute, Outlet, notFound } from '@tanstack/react-router';
import { localeSchema } from '@/lib/store';
import { catalogQuery } from '@/lib/catalog.functions';
import { StoreShell } from '@/components/store/store-shell';

export const Route = createFileRoute('/$locale')({ beforeLoad: ({ params }) => { const result = localeSchema.safeParse(params.locale); if (!result.success) { throw notFound(); } }, loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery), component: LocaleLayout });
function LocaleLayout() { const { locale } = Route.useParams(); return <StoreShell locale={localeSchema.parse(locale)}><Outlet /></StoreShell>; }
