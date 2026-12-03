import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from '@/components/admin/admin-i18n';
import { PageHeader, Panel } from '@/components/admin/admin-shell';
import { loadRates } from '@/lib/admin-data';
import { computePricing } from '@/lib/pricing';
import { PricingRules } from '@/components/admin/pricing-rules';

export const Route = createFileRoute('/admin/pricing')({ head: () => ({ meta: [{ title: 'CET — Pricing' }, { name: 'description', content: 'Review CET pricing rules and approve price proposals.' }, { property: 'og:title', content: 'CET — Pricing' }, { property: 'og:description', content: 'Review CET pricing rules and approve price proposals.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }), component: Pricing });

function Pricing(): React.ReactNode {
  const { t, num } = useAdminI18n();
  const show = (value: number | null): string => (value === null ? '—' : num(value));
  const rates = useQuery({ queryKey: ['admin', 'rates'], queryFn: loadRates });
  const rows = useQuery({ queryKey: ['admin', 'pricing'], queryFn: async () => { const { data, error } = await supabase.from('products').select('id,title,retail_price,additional_costs,preferred_supplier_id,supplier_products(supplier_id,purchase_price,promo_price,currency)').order('updated_at', { ascending: false }).limit(200); if (error !== null) { throw new Error(error.message); } return data; } });
  return (
    <>
      <PageHeader title={t('Pricing management')} description={t('Purchase cost versus selling price for the 200 most recently updated products. Confidential.')} />
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3">{t('Product')}</th><th className="p-3">{t('Total cost (₾)')}</th><th className="p-3">{t('Selling price (₾)')}</th><th className="p-3">{t('Markup')}</th><th className="p-3">{t('Margin')}</th><th className="p-3">{t('Gross profit')}</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.data?.map((row) => { const offer = row.supplier_products.find((item) => item.supplier_id === row.preferred_supplier_id) ?? row.supplier_products[0]; const p = computePricing({ purchasePrice: offer?.purchase_price ?? null, promoPurchasePrice: offer?.promo_price ?? null, exchangeRate: rates.data?.[offer?.currency ?? 'GEL'] ?? 0, additionalCosts: row.additional_costs, retailPrice: row.retail_price }); const negative = p.grossProfit !== null && p.grossProfit < 0; return (
              <tr key={row.id} className={negative ? 'bg-red-50' : ''}><td className="p-3"><Link to="/admin/products/$productId" params={{ productId: row.id }} className="font-medium hover:underline">{row.title}</Link></td><td className="p-3 tabular-nums">{show(p.totalCost)}</td><td className="p-3 tabular-nums">{row.retail_price === null ? <span className="text-amber-700">{t('Not set')}</span> : num(row.retail_price)}</td><td className="p-3">{p.markupPercent === null ? '—' : `${num(p.markupPercent, 1)}%`}</td><td className="p-3">{p.marginPercent === null ? '—' : `${num(p.marginPercent, 1)}%`}</td><td className="p-3 tabular-nums">{show(p.grossProfit)}</td></tr>
            ); })}
            {rows.data?.length === 0 ? <tr><td colSpan={6} className="p-6 text-center text-slate-500">{t('No products with prices yet.')}</td></tr> : null}
          </tbody>
        </table>
      </Panel>
      <div className="mt-6"><PricingRules /></div>
    </>
  );
}
