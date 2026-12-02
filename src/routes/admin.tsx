import { Link, createFileRoute, redirect } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { AdminShell } from '@/components/admin/admin-shell';

export const Route = createFileRoute('/admin')({
  ssr: false,
  head: () => ({ meta: [{ title: 'CET Administration' }, { name: 'robots', content: 'noindex' }] }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user === null) { throw redirect({ to: '/auth' }); }
    const { data: allowed, error } = await supabase.rpc('has_role', { _user_id: data.user.id, _role: 'admin' });
    return { isAdmin: error === null && allowed };
  },
  component: AdminGate,
});

function AdminGate(): React.ReactNode {
  const { isAdmin } = Route.useRouteContext();
  if (!isAdmin) {
    return <div className="grid min-h-screen place-items-center bg-[#f4f5f7] p-6 text-center"><div><h1 className="text-2xl font-bold">Administrator access required</h1><p className="mt-2 text-sm text-slate-500">This account does not have permission to open the CET operations console.</p><Link to="/" className="mt-4 inline-block text-sm font-semibold underline">Return to the store</Link></div></div>;
  }
  return <AdminShell />;
}
