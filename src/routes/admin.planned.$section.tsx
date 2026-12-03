import { createFileRoute } from '@tanstack/react-router';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import type { AdminKey } from '@/lib/admin-i18n';
import { PageHeader, Panel } from '@/components/admin/admin-shell';

const sections = new Map<string, readonly [AdminKey, AdminKey]>([['customers', ['Customers', 'Customer accounts already register and manage their own profiles. The administrator customer directory is part of the next phase.']], ['companies', ['Companies', 'Company accounts are captured at registration. Company membership management comes with the commerce phase.']], ['orders', ['Orders', 'Order submission, status workflow and notifications are delivered in the commerce phase.']], ['website', ['Website', 'Banners, homepage sections, legal pages and SEO editing are scheduled for the content-management phase.']], ['translations', ['Translation management', 'The translation workspace (Georgian, English and Russian side by side, missing-translation filters and approvals) is planned. Today translations are edited and approved on each product page.']], ['enrichment', ['AI enrichment', 'AI enrichment from supplier data and approved supplier links is planned. Every suggestion will show its source and need administrator approval.']]]);

export const Route = createFileRoute('/admin/planned/$section')({ component: Planned });

function Planned(): React.ReactNode {
  const { section } = Route.useParams();
  const { t } = useAdminI18n();
  const entry = sections.get(section);
  return <><PageHeader title={entry === undefined ? section : t(entry[0])} description={t('Future module')} /><Panel><p className="text-sm text-slate-600">{entry === undefined ? t('This module is planned.') : t(entry[1])}</p><p className="mt-2 text-xs text-slate-400">{t('No sample data is shown here on purpose.')}</p></Panel></>;
}
