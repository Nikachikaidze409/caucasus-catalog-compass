import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { defaultAdminLocale, formatAdminDate, formatAdminDateTime, formatAdminMoney, formatAdminNumber, formatSummary, statusLabel, translateAdmin, translateDynamic } from '@/lib/admin-i18n';
import type { Json } from '@/integrations/supabase/types';
import type { AdminKey, AdminLocale } from '@/lib/admin-i18n';

interface AdminI18n {
  locale: AdminLocale;
  setLocale: (next: AdminLocale) => void;
  t: (key: AdminKey, vars?: Readonly<Record<string, string | number>>) => string;
  tx: (text: string) => string;
  status: (code: string) => string;
  num: (value: number, digits?: number) => string;
  money: (value: number) => string;
  date: (iso: string) => string;
  dateTime: (iso: string) => string;
  summary: (value: Json) => string;
  errorMessage: (error: Readonly<Error> | null) => string;
}

const storageKey = 'cet-admin-locale';

function rememberAdminLocale(userId: string | null, next: AdminLocale): void {
  try {
    window.localStorage.setItem(storageKey, next);
    if (userId !== null) { window.localStorage.setItem(`${storageKey}:${userId}`, next); }
  } catch {
    // Storage unavailable: the profile copy still applies.
  }
}

export function readStoredAdminLocale(userId: string): AdminLocale | null {
  try {
    const value = window.localStorage.getItem(`${storageKey}:${userId}`) ?? window.localStorage.getItem(storageKey);
    return value === 'ka' || value === 'en' ? value : null;
  } catch { return null; }
}

export async function saveAdminLocale(userId: string, next: AdminLocale): Promise<boolean> {
  const { error } = await supabase.from('admin_preferences').upsert({ user_id: userId, locale: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  return error === null;
}

const Context = createContext<AdminI18n | null>(null);

export function AdminI18nProvider({ initialLocale, userId, children }: Readonly<{ initialLocale: AdminLocale; userId: string | null; children: ReactNode }>): ReactNode {
  const [locale, setLocaleState] = useState<AdminLocale>(initialLocale);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const setLocale = useCallback((next: AdminLocale): void => {
    setLocaleState(next);
    rememberAdminLocale(userId, next);
    if (userId !== null) { void saveAdminLocale(userId, next); }
  }, [userId]);
  const value = useMemo<AdminI18n>(() => ({
    locale,
    setLocale,
    t: (key, vars) => translateAdmin(locale, key, vars),
    tx: (text) => translateDynamic(locale, text),
    status: (code) => statusLabel(locale, code),
    num: (amount, digits) => formatAdminNumber(locale, amount, digits),
    money: (amount) => formatAdminMoney(locale, amount),
    date: (iso) => formatAdminDate(locale, iso),
    dateTime: (iso) => formatAdminDateTime(locale, iso),
    summary: (summary) => formatSummary(locale, summary),
    errorMessage: (error) => (error === null ? '' : translateDynamic(locale, error.message)),
  }), [locale, setLocale]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAdminI18n(): AdminI18n {
  const value = useContext(Context);
  if (value === null) { throw new Error('useAdminI18n must be used inside AdminI18nProvider'); }
  return value;
}

export { defaultAdminLocale };
