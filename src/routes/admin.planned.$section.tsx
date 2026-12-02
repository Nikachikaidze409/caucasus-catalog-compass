import { createFileRoute } from '@tanstack/react-router';
import { PageHeader, Panel } from '@/components/admin/admin-shell';

const notes = new Map<string, string>(Object.entries({ customers: 'Customer accounts already register and manage their own profiles. The administrator customer directory is part of the next phase.', companies: 'Company accounts are captured at registration. Company membership management comes with the commerce phase.', orders: 'Order submission, status workflow and notifications are delivered in the commerce phase.', website: 'Banners, homepage sections, legal pages and SEO editing are scheduled for the content-management phase.' }));

export const Route = createFileRoute('/admin/planned/$section')({ component: Planned });

function Planned(): React.ReactNode {
  const { section } = Route.useParams();
  return <><PageHeader title={section.charAt(0).toUpperCase() + section.slice(1)} description="Future module" /><Panel><p className="text-sm text-slate-600">{notes.get(section) ?? 'This module is planned.'}</p><p className="mt-2 text-xs text-slate-400">No sample data is shown here on purpose.</p></Panel></>;
}
