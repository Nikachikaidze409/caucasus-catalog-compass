import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAdminI18n } from "@/components/admin/admin-i18n";
import { Panel, inputClass } from "@/components/admin/admin-shell";
import { salesDashboardSchema } from "@/lib/commerce";
import type { AdminKey } from "@/lib/admin-i18n";

export function SalesDashboard(): React.ReactNode {
  const { t, num, money, errorMessage } = useAdminI18n();
  const [from, setFrom] = useState(() =>
    new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10),
  );
  const [to, setTo] = useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const sales = useQuery({
    queryKey: ["admin", "sales", from, to],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("sales_dashboard", {
        _from: new Date(`${from}T00:00:00`).toISOString(),
        _to: new Date(`${to}T00:00:00`).toISOString(),
      });
      if (error !== null) {
        throw new Error(error.message);
      }
      return salesDashboardSchema.parse(data);
    },
  });
  const counts: ReadonlyArray<readonly [AdminKey, number | undefined]> = [
    ["Total orders", sales.data?.total_orders],
    ["New orders", sales.data?.new_orders],
    ["Confirmed orders", sales.data?.confirmed_orders],
    ["Completed orders", sales.data?.completed_orders],
    ["Cancelled orders", sales.data?.cancelled_orders],
    ["Retail orders", sales.data?.retail_orders],
    ["Corporate orders", sales.data?.corporate_orders],
  ];
  const values: ReadonlyArray<readonly [AdminKey, number | undefined]> = [
    ["Submitted order value", sales.data?.submitted_order_value],
    ["Confirmed sales value", sales.data?.confirmed_sales_value],
    ["Received payments", sales.data?.received_payments],
    ["Recognized revenue (net)", sales.data?.recognized_revenue_net],
    ["Average order value", sales.data?.average_order_value],
    ["Expected gross profit", sales.data?.expected_gross_profit],
  ];
  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{t("Sales dashboard")}</h2>
          <p className="text-sm text-slate-500">
            {t(
              "Submitted orders, confirmed sales, received payments and recognized revenue are separate measures.",
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <label className="grid gap-1 text-xs">
            {t("From")}
            <input
              className={inputClass}
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
              }}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("To")}
            <input
              className={inputClass}
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
              }}
            />
          </label>
        </div>
      </div>
      {sales.isError ? (
        <Panel>
          <p className="text-red-700">{errorMessage(sales.error)}</p>
        </Panel>
      ) : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {counts.map(([label, value]) => (
          <Panel key={label}>
            <p className="text-xs text-slate-500">{t(label)}</p>
            <p className="mt-2 text-2xl font-bold">{value === undefined ? "—" : num(value)}</p>
          </Panel>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {values.map(([label, value]) => (
          <Panel key={label}>
            <p className="text-xs text-slate-500">{t(label)}</p>
            <p className="mt-2 text-xl font-bold">{value === undefined ? "—" : money(value)}</p>
          </Panel>
        ))}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[240px_minmax(0,1fr)]">
        <Panel>
          <p className="text-xs text-slate-500">{t("Expected gross margin")}</p>
          <p className="mt-2 text-3xl font-bold">
            {sales.data === undefined ? "—" : `${num(sales.data.expected_gross_margin)}%`}
          </p>
        </Panel>
        <Panel>
          <h3 className="mb-3 font-semibold">{t("Best-selling products")}</h3>
          {sales.data?.best_selling.length === 0 ? (
            <p className="text-sm text-slate-500">{t("No sales in this period.")}</p>
          ) : null}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <tbody className="divide-y divide-slate-100">
                {sales.data?.best_selling.map((product) => (
                  <tr key={`${product.product_name}-${product.model}`}>
                    <td className="py-2 font-medium">
                      {product.product_name}
                      <span className="block text-slate-500">{product.model}</span>
                    </td>
                    <td>{num(product.quantity)}</td>
                    <td className="text-right">{money(product.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </section>
  );
}
