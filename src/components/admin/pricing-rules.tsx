import { Button } from '@/components/ui/button';
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { Panel, buttonClass, ghostButtonClass, inputClass } from '@/components/admin/admin-shell';
import type { AdminKey } from '@/lib/admin-i18n';
import { rulePrice } from '@/lib/pricing';
import type { RuleMethod, RuleRounding } from '@/lib/pricing';

const scopes = ['all', 'supplier', 'brand', 'category', 'product'] as const;
type Scope = (typeof scopes)[number];
const scopeLabels: Readonly<Record<Scope, AdminKey>> = { all: 'All products', supplier: 'Supplier', brand: 'Brand', category: 'Category', product: 'Product' };
const methodLabels: Readonly<Record<RuleMethod, AdminKey>> = { fixed_profit: 'Fixed profit (₾)', markup: 'Markup %', target_margin: 'Target margin %' };
const roundingLabels: Readonly<Record<RuleRounding, AdminKey>> = { none: 'No rounding', whole: 'Round up to whole lari', nine: 'Round up to end in 9' };
const ruleSchema = z.object({ name: z.string().trim().min(2), scope: z.enum(scopes), scope_value: z.string(), method: z.enum(['fixed_profit', 'markup', 'target_margin']), value: z.number().min(0), rounding: z.enum(['none', 'whole', 'nine']), priority: z.number().int(), min_cost: z.number().nullable(), max_cost: z.number().nullable(), include_subcategories: z.boolean() });
const namesSchema = z.object({ ka: z.string(), en: z.string() });
const summarySchema = z.object({ proposals: z.number(), current_value: z.number(), proposed_value: z.number(), current_gross_profit: z.number(), projected_gross_profit: z.number(), projected_margin: z.number(), manual_overrides: z.number(), increases: z.number(), decreases: z.number() });
const pageSize = 50;

interface Form { name: string; scope: Scope; scope_value: string; method: RuleMethod; value: string; rounding: RuleRounding; priority: string; min_cost: string; max_cost: string; include_subcategories: boolean }
const emptyForm: Form = { name: '', scope: 'all', scope_value: '', method: 'target_margin', value: '20', rounding: 'nine', priority: '0', min_cost: '', max_cost: '', include_subcategories: true };
function optionalNumber(value: string): number | null { return value.trim() === '' ? null : Number(value); }

export function PricingRules(): ReactNode {
  const { t, num, money, locale, errorMessage, dateTime } = useAdminI18n();
  const client = useQueryClient();
  const [form, setForm] = useState<Form>(emptyForm);
  const [editing, setEditing] = useState<{ id: string; version: string } | null>(null);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const refresh = async (): Promise<void> => { await client.invalidateQueries({ queryKey: ['admin'] }); };
  const rules = useQuery({ queryKey: ['admin', 'pricing-rules'], queryFn: async () => { const { data, error } = await supabase.from('pricing_rules').select('*').order('priority', { ascending: false }).order('created_at'); if (error !== null) { throw new Error(error.message); } return data; } });
  const options = useQuery({ queryKey: ['admin', 'pricing-scope-options', locale], queryFn: async () => {
    const [suppliers, brands, categories] = await Promise.all([supabase.from('suppliers').select('id,legal_name').order('legal_name'), supabase.from('brands').select('name').order('name'), supabase.from('categories').select('id,names,parent_id').order('position')]);
    return { suppliers: suppliers.data ?? [], brands: brands.data ?? [], categories: (categories.data ?? []).map((row) => { const names = namesSchema.safeParse(row.names); return { id: row.id, parent_id: row.parent_id, name: names.success ? names.data[locale] : row.id }; }) };
  } });
  const proposals = useQuery({ queryKey: ['admin', 'pricing-proposals', page], queryFn: async () => {
    const { data, error, count } = await supabase.from('pricing_proposals').select('id,product_id,total_cost,current_price,proposed_price,manual_override,created_at,rule_snapshot,pricing_rules(name),products(title)', { count: 'exact' }).eq('status', 'pending').order('manual_override').order('created_at').range(page * pageSize, page * pageSize + pageSize - 1);
    if (error !== null) { throw new Error(error.message); }
    return { rows: data, total: count ?? 0 };
  } });
  const profitability = useQuery({ queryKey: ['admin', 'pricing-profitability'], queryFn: async () => { const { data, error } = await supabase.rpc('pricing_profitability_summary'); if (error !== null) { throw new Error(error.message); } return summarySchema.parse(data); } });
  const saveRule = useMutation({ mutationFn: async () => {
    const parsed = ruleSchema.safeParse({ ...form, value: Number(form.value), priority: Number(form.priority), min_cost: optionalNumber(form.min_cost), max_cost: optionalNumber(form.max_cost) });
    if (!parsed.success) { throw new Error(t('Check the highlighted values and try again.')); }
    if (parsed.data.scope !== 'all' && parsed.data.scope_value.trim() === '') { throw new Error(t('Choose what the rule applies to')); }
    if (parsed.data.method === 'target_margin' && parsed.data.value >= 100) { throw new Error(t('Target margin must be below 100%')); }
    if (parsed.data.min_cost !== null && parsed.data.max_cost !== null && parsed.data.max_cost < parsed.data.min_cost) { throw new Error(t('The cost range is invalid')); }
    if (editing === null) {
      const { data: auth } = await supabase.auth.getUser();
      const { error } = await supabase.from('pricing_rules').insert({ ...parsed.data, scope_value: parsed.data.scope === 'all' ? '' : parsed.data.scope_value, created_by: auth.user?.id ?? null });
      if (error !== null) { throw new Error(error.message); }
    } else {
      const current = rules.data?.find((rule) => rule.id === editing.id);
      if (current === undefined) { throw new Error(t('Pricing rule not found')); }
      const { error } = await supabase.rpc('save_pricing_rule_v2', { _rule_id: editing.id, _expected_updated_at: editing.version, _rule: { ...parsed.data, scope_value: parsed.data.scope === 'all' ? '' : parsed.data.scope_value, active: current.active } });
      if (error !== null) { throw new Error(error.message); }
    }
  }, onSuccess: async () => { setForm(emptyForm); setEditing(null); await refresh(); } });
  const toggleRule = useMutation({ mutationFn: async (rule: NonNullable<typeof rules.data>[number]) => {
    const { error } = await supabase.rpc('save_pricing_rule_v2', { _rule_id: rule.id, _expected_updated_at: rule.updated_at, _rule: { name: rule.name, scope: rule.scope, scope_value: rule.scope_value, min_cost: rule.min_cost, max_cost: rule.max_cost, method: rule.method, value: rule.value, rounding: rule.rounding, priority: rule.priority, active: !rule.active, include_subcategories: rule.include_subcategories } });
    if (error !== null) { throw new Error(error.message); }
  }, onSettled: refresh });
  const deleteRule = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from('pricing_rules').delete().eq('id', id); if (error !== null) { throw new Error(error.message); } }, onSettled: refresh });
  const calculate = useMutation({ mutationFn: async () => { const { data, error } = await supabase.rpc('calculate_pricing_proposals'); if (error !== null) { throw new Error(error.message); } return z.object({ proposals: z.number() }).parse(data).proposals; }, onSuccess: async () => { setSelected(new Set()); setPage(0); await refresh(); } });
  const decide = useMutation({ mutationFn: async ({ ids, approve }: Readonly<{ ids: ReadonlyArray<string>; approve: boolean }>) => { const { data, error } = await supabase.rpc('decide_pricing_proposals', { _ids: [...ids], _approve: approve }); if (error !== null) { throw new Error(error.message); } return z.object({ total: z.number(), manual_overrides_preserved: z.number() }).parse(data); }, onSuccess: async () => { setSelected(new Set()); await refresh(); } });
  const failure = saveRule.error ?? toggleRule.error ?? deleteRule.error ?? calculate.error ?? decide.error;
  const preview = rulePrice(100, form.method, Number(form.value), form.rounding);
  const set = (patch: Partial<Form>): void => { setForm({ ...form, ...patch }); };
  const rows = proposals.data?.rows ?? [];
  const safeIds = rows.filter((row) => !row.manual_override).map((row) => row.id);
  const selectedSafeIds = rows.filter((row) => selected.has(row.id) && !row.manual_override).map((row) => row.id);
  const total = proposals.data?.total ?? 0;
  const scopeName = (scope: string, value: string): string => {
    if (scope === 'supplier') { return options.data?.suppliers.find((s) => s.id === value)?.legal_name ?? value; }
    if (scope === 'category') { return options.data?.categories.find((c) => c.id === value)?.name ?? value; }
    return value;
  };
  const toggle = (id: string): void => { const next = new Set(selected); if (next.has(id)) { next.delete(id); } else { next.add(id); } setSelected(next); };
  const editRule = (rule: NonNullable<typeof rules.data>[number]): void => {
    const scope = z.enum(scopes).catch('all').parse(rule.scope);
    setForm({ name: rule.name, scope, scope_value: rule.scope_value, method: z.enum(['fixed_profit', 'markup', 'target_margin']).catch('markup').parse(rule.method), value: String(rule.value), rounding: z.enum(['none', 'whole', 'nine']).catch('whole').parse(rule.rounding), priority: String(rule.priority), min_cost: rule.min_cost === null ? '' : String(rule.min_cost), max_cost: rule.max_cost === null ? '' : String(rule.max_cost), include_subcategories: rule.include_subcategories });
    setEditing({ id: rule.id, version: rule.updated_at });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      {failure === null ? null : <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{errorMessage(failure)}</p>}
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{editing === null ? t('Pricing rules') : t('Edit pricing rule')}</h2><p className="mt-1 max-w-4xl text-xs text-muted-foreground">{t('Highest priority wins, then product, supplier, nearest category, brand and all products. A narrower cost range and then the older rule break remaining ties. Rules create proposals only; prices change after approval.')}</p></div>{editing === null ? null : <Button type="button" variant="outline" className={ghostButtonClass} onClick={() => { setEditing(null); setForm(emptyForm); }}>{t('Cancel edit')}</Button>}</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-medium">{t('Rule name')}<input className={inputClass} value={form.name} onChange={(e) => { set({ name: e.target.value }); }} /></label>
          <label className="text-xs font-medium">{t('Applies to')}<select className={inputClass} value={form.scope} onChange={(e) => { const scope = z.enum(scopes).parse(e.target.value); set({ scope, scope_value: '' }); }}>{scopes.map((s) => <option key={s} value={s}>{t(scopeLabels[s])}</option>)}</select></label>
          {form.scope === 'all' ? null : <label className="text-xs font-medium">{t(scopeLabels[form.scope])}{form.scope === 'product' ? <input className={inputClass} placeholder={t('Product ID')} value={form.scope_value} onChange={(e) => { set({ scope_value: e.target.value.trim() }); }} /> : <select className={inputClass} value={form.scope_value} onChange={(e) => { set({ scope_value: e.target.value }); }}><option value="">{t('Choose…')}</option>{form.scope === 'supplier' ? options.data?.suppliers.map((s) => <option key={s.id} value={s.id}>{s.legal_name}</option>) : null}{form.scope === 'brand' ? options.data?.brands.map((b) => <option key={b.name} value={b.name}>{b.name}</option>) : null}{form.scope === 'category' ? options.data?.categories.map((c) => <option key={c.id} value={c.id}>{c.parent_id === null ? '' : '— '}{c.name}</option>) : null}</select>}</label>}
          <label className="text-xs font-medium">{t('Method')}<select className={inputClass} value={form.method} onChange={(e) => { set({ method: z.enum(['fixed_profit', 'markup', 'target_margin']).parse(e.target.value) }); }}>{(['fixed_profit', 'markup', 'target_margin'] as const).map((m) => <option key={m} value={m}>{t(methodLabels[m])}</option>)}</select></label>
          <label className="text-xs font-medium">{t('Value')}<input className={inputClass} type="number" min="0" step="0.01" value={form.value} onChange={(e) => { set({ value: e.target.value }); }} /></label>
          <label className="text-xs font-medium">{t('Rounding')}<select className={inputClass} value={form.rounding} onChange={(e) => { set({ rounding: z.enum(['none', 'whole', 'nine']).parse(e.target.value) }); }}>{(['none', 'whole', 'nine'] as const).map((r) => <option key={r} value={r}>{t(roundingLabels[r])}</option>)}</select></label>
          <label className="text-xs font-medium">{t('Priority')}<input className={inputClass} type="number" step="1" value={form.priority} onChange={(e) => { set({ priority: e.target.value }); }} /></label>
          <label className="text-xs font-medium">{t('Minimum total cost (₾)')}<input className={inputClass} type="number" min="0" value={form.min_cost} onChange={(e) => { set({ min_cost: e.target.value }); }} /></label>
          <label className="text-xs font-medium">{t('Maximum total cost (₾)')}<input className={inputClass} type="number" min="0" value={form.max_cost} onChange={(e) => { set({ max_cost: e.target.value }); }} /></label>
        </div>
        {form.scope === 'category' ? <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.include_subcategories} onChange={(e) => { set({ include_subcategories: e.target.checked }); }} />{t('Apply to this category and all descendant subcategories')}</label> : null}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="button" className={`${buttonClass} h-auto min-h-9 max-w-full whitespace-normal py-2`} disabled={saveRule.isPending} onClick={() => { saveRule.mutate(); }}>{saveRule.isPending ? t('Saving…') : editing === null ? t('Add rule') : t('Save rule changes')}</Button>
          <span className="text-xs text-muted-foreground">{t('Example: total cost 100 ₾ → {price}', { price: preview === null ? '—' : money(preview) })}</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[850px] text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground"><tr><th className="p-2">{t('Rule name')}</th><th className="p-2">{t('Applies to')}</th><th className="p-2">{t('Method')}</th><th className="p-2">{t('Cost range')}</th><th className="p-2">{t('Priority')}</th><th className="p-2">{t('Status')}</th><th className="p-2" /></tr></thead>
            <tbody className="divide-y divide-border">
              {rules.data?.map((rule) => { const scope = z.enum(scopes).catch('all').parse(rule.scope); const method = z.enum(['fixed_profit', 'markup', 'target_margin']).catch('markup').parse(rule.method); return (
                <tr key={rule.id}><td className="p-2 font-medium">{rule.name}</td><td className="p-2">{t(scopeLabels[scope])}{rule.scope_value === '' ? '' : `: ${scopeName(rule.scope, rule.scope_value)}`}{scope === 'category' && rule.include_subcategories ? <span className="block text-xs text-muted-foreground">{t('Includes subcategories')}</span> : null}</td><td className="p-2">{t(methodLabels[method])} {num(rule.value)}</td><td className="p-2 tabular-nums">{rule.min_cost === null ? '0' : num(rule.min_cost)} – {rule.max_cost === null ? '∞' : num(rule.max_cost)}</td><td className="p-2">{rule.priority}</td>
                  <td className="p-2"><Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} onClick={() => { toggleRule.mutate(rule); }}>{rule.active ? t('Active') : t('Inactive')}</Button></td>
                  <td className="p-2 text-right"><div className="flex justify-end gap-2"><Button type="button" variant="outline" className={ghostButtonClass} onClick={() => { editRule(rule); }}>{t('Edit')}</Button><Button type="button" className="text-xs text-destructive hover:underline" onClick={() => { if (window.confirm(t('Delete this rule?'))) { deleteRule.mutate(rule.id); } }}>{t('Delete')}</Button></div></td></tr>
              ); })}
              {rules.data?.length === 0 ? <tr><td colSpan={7} className="p-4 text-center text-muted-foreground">{t('No pricing rules yet.')}</td></tr> : null}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <div className="min-w-0"><h2 className="font-semibold">{t('Bulk profitability preview')}</h2><p className="mt-1 text-xs text-muted-foreground">{t('Bulk calculation uses the preferred supplier (or the lowest current offer), exchange rates and additional costs. Products with a manual price override are flagged and always preserved during automated approval.')}</p></div>
          <Button type="button" className={`${buttonClass} h-auto min-h-9 max-w-full whitespace-normal py-2`} disabled={calculate.isPending} onClick={() => { calculate.mutate(); }}>{calculate.isPending ? t('Calculating…') : t('Calculate proposals')}</Button>
        </div>
        {profitability.data === undefined ? null : <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          <div><dt className="text-xs text-muted-foreground">{t('Proposals')}</dt><dd className="font-semibold">{num(profitability.data.proposals)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t('Current gross profit')}</dt><dd className="font-semibold">{money(profitability.data.current_gross_profit)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t('Projected gross profit')}</dt><dd className="font-semibold">{money(profitability.data.projected_gross_profit)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t('Projected gross margin')}</dt><dd className="font-semibold">{num(profitability.data.projected_margin, 1)}%</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t('Price increases')}</dt><dd className="font-semibold">{num(profitability.data.increases)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t('Price decreases')}</dt><dd className="font-semibold">{num(profitability.data.decreases)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t('Manual prices preserved')}</dt><dd className="font-semibold">{num(profitability.data.manual_overrides)}</dd></div>
        </dl>}
        {calculate.data === undefined ? null : <p className="mt-2 text-sm text-primary">{t('{n} price proposals are ready for review.', { n: num(calculate.data) })}</p>}
        {decide.data === undefined ? null : <p className="mt-2 text-sm text-primary">{t('{n} proposals processed; {manual} manual prices preserved.', { n: num(decide.data.total), manual: num(decide.data.manual_overrides_preserved) })}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" className={`${buttonClass} h-auto min-h-9 max-w-full whitespace-normal py-2`} disabled={selectedSafeIds.length === 0 || decide.isPending} onClick={() => { decide.mutate({ ids: selectedSafeIds, approve: true }); }}>{t('Approve selected without overrides ({n})', { n: selectedSafeIds.length })}</Button>
          <Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={safeIds.length === 0 || decide.isPending} onClick={() => { if (window.confirm(t('Approve {n} proposals on this page? Manual overrides are skipped.', { n: safeIds.length }))) { decide.mutate({ ids: safeIds, approve: true }); } }}>{t('Approve page without overrides')}</Button>
          <Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={selected.size === 0 || decide.isPending} onClick={() => { decide.mutate({ ids: [...selected], approve: false }); }}>{t('Reject selected')}</Button>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[850px] text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground"><tr><th className="p-2"><span className="sr-only">{t('Select row')}</span></th><th className="p-2">{t('Product')}</th><th className="p-2">{t('Rule name')}</th><th className="p-2">{t('Total cost (₾)')}</th><th className="p-2">{t('Current price')}</th><th className="p-2">{t('Proposed price')}</th><th className="p-2">{t('Gross profit')}</th><th className="p-2">{t('Gross margin')}</th><th className="p-2">{t('Calculated')}</th></tr></thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id} className={row.manual_override ? 'bg-promotion' : ''}>
                  <td className="p-2"><input type="checkbox" aria-label={t('Select row')} checked={selected.has(row.id)} onChange={() => { toggle(row.id); }} /></td>
                  <td className="p-2"><Link to="/admin/products/$productId" params={{ productId: row.product_id }} className="font-medium hover:underline">{row.products.title}</Link>{row.manual_override ? <span className="ml-2 rounded bg-promotion px-1.5 text-[10px] font-semibold">{t('Manual override')}</span> : null}</td>
                  <td className="p-2">{row.pricing_rules?.name ?? z.object({ name: z.string() }).catch({ name: '—' }).parse(row.rule_snapshot).name}</td>
                  <td className="p-2 tabular-nums">{num(row.total_cost)}</td><td className="p-2 tabular-nums">{row.current_price === null ? '—' : num(row.current_price)}</td><td className="p-2 font-semibold tabular-nums">{num(row.proposed_price)}</td>
                  <td className="p-2 tabular-nums">{money(row.proposed_price - row.total_cost)}</td><td className="p-2 tabular-nums">{row.proposed_price > 0 ? `${num(((row.proposed_price - row.total_cost) / row.proposed_price) * 100, 1)}%` : '—'}</td><td className="p-2 text-xs">{dateTime(row.created_at)}</td>
                </tr>
              ))}
              {rows.length === 0 ? <tr><td colSpan={9} className="p-4 text-center text-muted-foreground">{t('No pending price proposals.')}</td></tr> : null}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground"><span>{t('{from}–{to} of {total}', { from: total === 0 ? 0 : page * pageSize + 1, to: Math.min(total, (page + 1) * pageSize), total })}</span><div className="flex gap-2"><Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={page === 0} onClick={() => { setPage(page - 1); }}>{t('Previous')}</Button><Button type="button" variant="outline" className={`${ghostButtonClass} h-auto min-h-9 max-w-full whitespace-normal py-2 text-foreground`} disabled={(page + 1) * pageSize >= total} onClick={() => { setPage(page + 1); }}>{t('Next')}</Button></div></div>
        <p className="mt-2 text-[11px] text-muted-foreground">{t('Approved prices apply to master products; published products show them after you publish again.')}</p>
      </Panel>
    </div>
  );
}
