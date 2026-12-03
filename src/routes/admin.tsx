import { Link, createFileRoute, redirect } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { AdminShell } from '@/components/admin/admin-shell';
import { AdminI18nProvider, readStoredAdminLocale, saveAdminLocale, useAdminI18n } from '@/components/admin/admin-i18n';
import { adminLocaleSchema, defaultAdminLocale } from '@/lib/admin-i18n';

export const Route = createFileRoute('/admin')({
  ssr: false,
  head: () => ({ meta: [{ title: 'CET — ადმინისტრირება' }, { name: 'robots', content: 'noindex' }] }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user === null) { throw redirect({ to: '/auth' }); }
    const { data: allowed, error } = await supabase.rpc('has_role', { _user_id: data.user.id, _role: 'admin' });
    const preference = await supabase.from('admin_preferences').select('locale').eq('user_id', data.user.id).maybeSingle();
    const parsed = adminLocaleSchema.safeParse(preference.data?.locale);
    const stored = readStoredAdminLocale(data.user.id);
    const isAdmin = error === null && allowed;
    // Profile wins; the browser copy covers a failed or not-yet-synced save, and is pushed back to the profile.
    if (!parsed.success && stored !== null && isAdmin) { void saveAdminLocale(data.user.id, stored); }
    const adminLocale = parsed.success ? parsed.data : (stored ?? defaultAdminLocale);
    return { isAdmin, adminLocale, userId: data.user.id };
  },
  component: AdminGate,
});

function AdminGate(): React.ReactNode {
  const { isAdmin, adminLocale, userId } = Route.useRouteContext();
  return <AdminI18nProvider initialLocale={adminLocale} userId={isAdmin ? userId : null}>{isAdmin ? <AdminShell /> : <NoAccess />}</AdminI18nProvider>;
}

function NoAccess(): React.ReactNode {
  const { t } = useAdminI18n();
  return <div className="grid min-h-screen place-items-center bg-[#f4f5f7] p-6 text-center"><div><h1 className="text-2xl font-bold">{t('Administrator access required')}</h1><p className="mt-2 text-sm text-slate-500">{t('This account does not have permission to open the CET operations console.')}</p><Link to="/" className="mt-4 inline-block text-sm font-semibold underline">{t('Return to the store')}</Link></div></div>;
}
