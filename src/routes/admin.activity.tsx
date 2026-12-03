import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { PageHeader, Panel } from '@/components/admin/admin-shell';

export const Route = createFileRoute('/admin/activity')({ component: Activity });

function Activity(): React.ReactNode {
  const { t, status, dateTime, summary } = useAdminI18n();
  const logs = useQuery({ queryKey: ['admin', 'activity'], queryFn: async () => { const { data, error } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(200); if (error !== null) { throw new Error(error.message); } return data; } });
  return (
    <>
      <PageHeader title={t('Activity logs')} description={t('Imports, rollbacks, publications and protected-field changes.')} />
      <Panel className="p-0"><ul className="divide-y divide-slate-100 text-sm">{logs.data?.map((log) => <li key={log.id} className="grid grid-cols-1 gap-1 p-3 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-3"><span className="text-xs text-slate-500">{dateTime(log.created_at)}</span><span className="min-w-0"><b>{status(log.action)}</b> · {status(log.entity)} <span className="text-xs text-slate-500">{summary(log.details)}</span></span></li>)}{logs.data?.length === 0 ? <li className="p-6 text-center text-slate-500">{t('No activity yet.')}</li> : null}</ul></Panel>
    </>
  );
}
