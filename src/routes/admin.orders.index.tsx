import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAdminI18n } from "@/components/admin/admin-i18n";
import { PageHeader, Panel, ghostButtonClass, inputClass } from "@/components/admin/admin-shell";
import { adminOrderListSchema, orderStatuses } from "@/lib/commerce";
import { downloadText, toCsv } from "@/lib/admin-data";

export const Route = createFileRoute("/admin/orders/")({
  head: () => ({
    meta: [{ title: "CET — Order management" }, { name: "robots", content: "noindex" }],
  }),
  component: OrdersPage,
});
function OrdersPage(): React.ReactNode {
  const { t, num, money, dateTime, status, errorMessage } = useAdminI18n();
  const [q, setQ] = useState("");
  const [orderStatus, setOrderStatus] = useState("all");
  const [type, setType] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const filters = { q, status: orderStatus, type, from, to };
  const orders = useQuery({
    queryKey: ["admin", "orders", filters, page],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_orders", {
        _q: q.trim(),
        _status: orderStatus,
        _type: type,
        _from: new Date(`${from === "" ? "1970-01-01" : from}T00:00:00`).toISOString(),
        _to: new Date(`${to === "" ? "9999-12-31" : to}T00:00:00`).toISOString(),
        _page: page,
        _page_size: 50,
      });
      if (error !== null) {
        throw new Error(error.message);
      }
      return adminOrderListSchema.parse(data);
    },
  });
  async function exportOrders(): Promise<void> {
    const { data, error } = await supabase.rpc("admin_orders", {
      _q: q.trim(),
      _status: orderStatus,
      _type: type,
      _from: new Date(`${from === "" ? "1970-01-01" : from}T00:00:00`).toISOString(),
      _to: new Date(`${to === "" ? "9999-12-31" : to}T00:00:00`).toISOString(),
      _page: 1,
      _page_size: 1000,
    });
    if (error !== null) {
      throw new Error(error.message);
    }
    const result = adminOrderListSchema.parse(data);
    downloadText(
      "cet-orders.csv",
      toCsv([
        [
          t("Order number"),
          t("Date"),
          t("Customer"),
          t("Email"),
          t("Type"),
          t("Status"),
          t("Net total"),
          t("VAT"),
          t("Total"),
          t("Paid"),
        ],
        ...result.items.map((order) => [
          order.order_number,
          order.created_at,
          order.customer_snapshot.contact_person,
          order.customer_snapshot.email,
          order.customer_type,
          order.status,
          order.net_total,
          order.vat_total,
          order.grand_total,
          order.paid_total,
        ]),
      ]),
    );
  }
  return (
    <>
      <PageHeader
        title={t("Orders")}
        description={t(
          "Manage submitted orders, payments, delivery adjustments and customer timelines.",
        )}
        actions={
          <button
            type="button"
            className={ghostButtonClass}
            onClick={() => {
              void exportOrders();
            }}
          >
            <Download size={15} />
            {t("Export orders")}
          </button>
        }
      />
      <Panel className="mb-4">
        <div className="grid gap-3 md:grid-cols-5">
          <label className="grid gap-1 text-xs">
            {t("Search")}
            <input
              className={inputClass}
              value={q}
              onChange={(event) => {
                setQ(event.target.value);
                setPage(1);
              }}
              placeholder={t("Order, customer, email or company")}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("Status")}
            <select
              className={inputClass}
              value={orderStatus}
              onChange={(event) => {
                setOrderStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">{t("All statuses")}</option>
              {orderStatuses.map((value) => (
                <option key={value} value={value}>
                  {status(value)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs">
            {t("Customer type")}
            <select
              className={inputClass}
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">{t("All")}</option>
              <option value="individual">{t("Individual")}</option>
              <option value="company">{t("Company")}</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs">
            {t("From")}
            <input
              className={inputClass}
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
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
                setPage(1);
              }}
            />
          </label>
        </div>
      </Panel>
      {orders.isError ? (
        <Panel>
          <p className="text-red-700">{errorMessage(orders.error)}</p>
        </Panel>
      ) : null}
      <Panel className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-xs">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="py-2">{t("Order")}</th>
              <th>{t("Customer")}</th>
              <th>{t("Type")}</th>
              <th>{t("Status")}</th>
              <th>{t("Payment status")}</th>
              <th>{t("Total")}</th>
              <th>{t("Date")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.data?.items.map((order) => (
              <tr key={order.id}>
                <td className="py-3">
                  <Link
                    to="/admin/orders/$orderId"
                    params={{ orderId: order.id }}
                    className="font-semibold text-sky-700 underline"
                  >
                    {order.order_number}
                  </Link>
                  <span className="block text-slate-500">
                    {num(order.item_count)} {t("items")}
                  </span>
                </td>
                <td>
                  {order.customer_snapshot.contact_person}
                  <span className="block text-slate-500">{order.customer_snapshot.email}</span>
                </td>
                <td>{t(order.customer_type === "company" ? "Company" : "Individual")}</td>
                <td>{status(order.status)}</td>
                <td>{status(order.payment_status)}</td>
                <td className="font-semibold">{money(order.grand_total)}</td>
                <td>{dateTime(order.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.data?.items.length === 0 ? (
          <p className="py-5 text-sm text-slate-500">{t("No orders match these filters.")}</p>
        ) : null}
      </Panel>
      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          className={ghostButtonClass}
          disabled={page <= 1}
          onClick={() => {
            setPage(page - 1);
          }}
        >
          {t("Previous")}
        </button>
        <span className="text-sm">{t("Page {page}", { page: num(page) })}</span>
        <button
          type="button"
          className={ghostButtonClass}
          disabled={(orders.data?.items.length ?? 0) < 50}
          onClick={() => {
            setPage(page + 1);
          }}
        >
          {t("Next")}
        </button>
      </div>
    </>
  );
}
