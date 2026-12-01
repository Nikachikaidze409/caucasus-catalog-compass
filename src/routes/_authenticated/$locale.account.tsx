import { createFileRoute } from '@tanstack/react-router';
import { AccountPage, profileOptions } from '@/components/store/account-page';
import { StoreShell } from '@/components/store/store-shell';
import { catalogQuery } from '@/lib/catalog.functions';
import { localeSchema, copy } from '@/lib/store';
export const Route = createFileRoute('/_authenticated/$locale/account')({ loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(catalogQuery),context.queryClient.ensureQueryData(profileOptions)]); }, head: ({ params }) => { const text = copy[localeSchema.parse(params.locale)]; const title = `${text.profile} | CET`; return { meta: [{ title }, { name: 'description', content: text.account }, { property: 'og:title', content: title }, { property: 'og:description', content: text.account }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }; }, component: Account });
function Account() { const locale = localeSchema.parse(Route.useParams().locale); return <StoreShell locale={locale}><AccountPage locale={locale} /></StoreShell>; }
