import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PageHeader, Panel, buttonClass, errorText, inputClass } from '@/components/admin/admin-shell';
import { loadRates, ratesSchema } from '@/lib/admin-data';

export const Route = createFileRoute('/admin/settings')({ component: SettingsPage });

function SettingsPage(): React.ReactNode {
  const client = useQueryClient();
  const rates = useQuery({ queryKey: ['admin', 'rates'], queryFn: loadRates });
  const [draft, setDraft] = useState<Record<string, string>>({});
  useEffect(() => { if (rates.data !== undefined) { setDraft(Object.fromEntries(Object.entries(rates.data).map(([key, value]) => [key, String(value)]))); } }, [rates.data]);
  const save = useMutation({ mutationFn: async () => { const value = ratesSchema.parse(Object.fromEntries(Object.entries(draft).map(([key, rate]) => [key, Number(rate)]))); const { error } = await supabase.from('website_settings').update({ value }).eq('key', 'exchange_rates'); if (error !== null) { throw new Error(error.message); } }, onSuccess: async () => { await client.invalidateQueries({ queryKey: ['admin'] }); } });
  return (
    <>
      <PageHeader title="Settings" description="Internal configuration. These values are private." />
      <Panel className="max-w-lg">
        <h2 className="font-semibold">Exchange rates to GEL</h2>
        <p className="mb-3 text-xs text-slate-500">Used to convert supplier purchase prices into lari for cost and margin calculations. Enter today's rates manually.</p>
        {Object.entries(draft).map(([currency, value]) => <label key={currency} className="mb-2 grid grid-cols-[80px_minmax(0,1fr)] items-center gap-2 text-sm font-medium">{currency}<input className={inputClass} type="number" step="0.0001" disabled={currency === 'GEL'} value={value} onChange={(event) => { setDraft({ ...draft, [currency]: event.target.value }); }} /></label>)}
        {save.isError ? <p className="text-sm text-red-700">{errorText(save.error)}</p> : null}
        {save.isSuccess ? <p className="text-sm text-emerald-700">Saved.</p> : null}
        <button type="button" className={`${buttonClass} mt-2`} onClick={() => { save.mutate(); }}>Save rates</button>
      </Panel>
    </>
  );
}
