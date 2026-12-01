import { createFileRoute } from '@tanstack/react-router';
import { HomePage } from '@/components/store/home-page';
import { localeSchema, discoverySchema, copy } from '@/lib/store';

export const Route = createFileRoute('/$locale/')({ validateSearch: discoverySchema, head: ({ params }) => { const locale = localeSchema.parse(params.locale); const title = `CET — ${copy[locale].footer}`; return { meta: [{ title }, { name: 'description', content: copy[locale].aboutText }, { property: 'og:title', content: title }, { property: 'og:description', content: copy[locale].aboutText }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }; }, component: LocalizedHome });
function LocalizedHome() { return <HomePage locale={localeSchema.parse(Route.useParams().locale)} />; }
