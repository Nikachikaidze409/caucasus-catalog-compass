import { createFileRoute } from '@tanstack/react-router';
import { AuthPage } from '@/components/store/auth-page';
import { localeSchema, copy } from '@/lib/store';
export const Route = createFileRoute('/$locale/auth')({ head: ({ params }) => { const text = copy[localeSchema.parse(params.locale)]; const title = `${text.account} | CET`; return { meta: [{ title }, { name: 'description', content: text.login }, { property: 'og:title', content: title }, { property: 'og:description', content: text.login }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }; }, component: Auth });
function Auth() { return <AuthPage locale={localeSchema.parse(Route.useParams().locale)} />; }
