import { Link, Outlet, useNavigate } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import type { AdminKey, AdminLocale } from '@/lib/admin-i18n';
import { BarChart3, Boxes, Building2, FileSpreadsheet, FolderTree, Globe2, History, Languages, ListChecks, LogOut, MapPinned, Package, Receipt, Settings, Sparkles, Tag, Truck, Users } from 'lucide-react';

interface NavItem { label: AdminKey; to: string; icon: ReactNode; planned?: boolean }
const nav: ReadonlyArray<NavItem> = [
  { label: 'Dashboard', to: '/admin', icon: <BarChart3 size={16} /> },
  { label: 'Products', to: '/admin/products', icon: <Package size={16} /> },
  { label: 'Categories', to: '/admin/categories', icon: <FolderTree size={16} /> },
  { label: 'Brands', to: '/admin/brands', icon: <Tag size={16} /> },
  { label: 'Suppliers', to: '/admin/suppliers', icon: <Truck size={16} /> },
  { label: 'Product imports', to: '/admin/imports', icon: <FileSpreadsheet size={16} /> },
  { label: 'Import history', to: '/admin/history', icon: <History size={16} /> },
  { label: 'Pricing', to: '/admin/pricing', icon: <Receipt size={16} /> },
  { label: 'Customers', to: '/admin/customers', icon: <Users size={16} /> },
  { label: 'Companies', to: '/admin/companies', icon: <Building2 size={16} /> },
  { label: 'Orders', to: '/admin/orders', icon: <Boxes size={16} /> },
  { label: 'VAT and delivery', to: '/admin/delivery', icon: <MapPinned size={16} /> },
  { label: 'Website', to: '/admin/planned/website', icon: <Globe2 size={16} />, planned: true },
  { label: 'Translations', to: '/admin/translations', icon: <Languages size={16} /> },
  { label: 'AI enrichment', to: '/admin/enrichment', icon: <Sparkles size={16} /> },
  { label: 'Activity logs', to: '/admin/activity', icon: <ListChecks size={16} /> },
  { label: 'Settings', to: '/admin/settings', icon: <Settings size={16} /> },
];

const languages: ReadonlyArray<readonly [AdminLocale, string]> = [['ka', 'ქართული'], ['en', 'English']];

function LanguageSwitcher(): ReactNode {
  const { locale, setLocale, t } = useAdminI18n();
  return (
    <div role="group" aria-label={t('Admin panel language')} className="inline-flex shrink-0 rounded-md border border-slate-300 bg-white p-0.5 text-xs font-semibold">
      {languages.map(([code, label]) => <button key={code} type="button" lang={code} aria-pressed={locale === code} onClick={() => { setLocale(code); }} className={`rounded px-3 py-1.5 ${locale === code ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{label}</button>)}
    </div>
  );
}

function SignOutButton({ className }: Readonly<{ className: string }>): ReactNode {
  const { t } = useAdminI18n();
  const navigate = useNavigate();
  const client = useQueryClient();
  async function signOut(): Promise<void> {
    await client.cancelQueries();
    client.clear();
    const { error } = await supabase.auth.signOut();
    if (error === null) { await navigate({ to: '/auth', replace: true }); }
  }
  return (
    <button type="button" onClick={() => { void signOut(); }} className={className}>
      <LogOut size={16} />
      <span>{t('Sign out')}</span>
    </button>
  );
}

export function AdminShell(): ReactNode {
  const { t } = useAdminI18n();
  return (
    <div className="grid min-h-screen grid-cols-1 content-start bg-[#f4f5f7] text-[#111827] lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="bg-[#0f172a] px-4 py-4 text-slate-300 lg:py-6 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <Link to="/admin" className="mb-3 block px-2 lg:mb-8">
          <span className="text-xl font-extrabold tracking-[0.2em] text-white">CET</span>
          <span className="block text-[11px] uppercase tracking-[0.18em] text-slate-500">{t('Operations console')}</span>
        </Link>
        <nav aria-label={t('Main navigation')} className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
          {nav.map((item) => (
            <Link key={item.label} to={item.to} activeOptions={{ exact: item.to === '/admin' }} className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-2 py-2 text-[13px] lg:shrink lg:gap-3 font-medium hover:bg-white/5 hover:text-white data-[status=active]:bg-white/10 data-[status=active]:text-white">
              {item.icon}<span className="min-w-0 lg:flex-1 lg:truncate">{t(item.label)}</span>
              {item.planned === true ? <span className="rounded bg-white/10 px-1.5 text-[10px] uppercase text-slate-400">{t('Soon')}</span> : null}
            </Link>
          ))}
        </nav>
        <Link to="/" className="mt-8 hidden px-2 text-xs lg:block text-slate-500 hover:text-white">{t('← View storefront')}</Link>
        <SignOutButton className="mt-2 hidden w-full items-center gap-2 rounded-md px-2 py-2 text-xs text-slate-500 hover:bg-white/5 hover:text-white lg:flex" />
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8"><div className="mb-4 flex flex-wrap items-center justify-end gap-2"><LanguageSwitcher /><SignOutButton className={ghostButtonClass} /></div><Outlet /></main>
    </div>
  );
}

export function PageHeader({ title, description, actions }: Readonly<{ title: string; description?: string; actions?: ReactNode }>): ReactNode {
  return (
    <header className="mb-6 grid grid-cols-1 items-end gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0"><h1 className="text-2xl font-bold tracking-tight">{title}</h1>{description === undefined ? null : <p className="mt-1 text-sm text-slate-500">{description}</p>}</div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </header>
  );
}

export function Panel({ children, className }: Readonly<{ children: ReactNode; className?: string }>): ReactNode {
  return <section className={`rounded-lg border border-slate-200 bg-white p-5 shadow-xs ${className ?? ''}`}>{children}</section>;
}

export const inputClass = 'h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-hidden focus:border-slate-900';
export const buttonClass = 'inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[#0f172a] px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50';
export const ghostButtonClass = 'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50';

export function errorText(error: Readonly<Error> | null): string { return error === null ? '' : error.message; }
