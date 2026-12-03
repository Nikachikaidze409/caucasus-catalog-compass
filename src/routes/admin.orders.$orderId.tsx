import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAdminI18n } from "@/components/admin/admin-i18n";
import {
  PageHeader,
  Panel,
  buttonClass,
  ghostButtonClass,
  inputClass,
} from "@/components/admin/admin-shell";
import { adminOrderDetailSchema, orderStatuses } from "@/lib/commerce";

export const Route = createFileRoute("/admin/orders/$orderId")({
  head: () => ({
    meta: [{ title: "CET — Order details" }, { name: "robots", content: "noindex" }],
  }),
  component: OrderDetail,
});
function OrderDetail(): React.ReactNode {
  const { orderId } = Route.useParams();
  const { t, num, money, dateTime, status, errorMessage } = useAdminI18n();
  const client = useQueryClient();
  const [nextStatus, setNextStatus] = useState("");
  const [fee, setFee] = useState("");
  const [taxExempt, setTaxExempt] = useState(false);
  const [comment, setComment] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");
  const [reference, setReference] = useState("");
  const [initialized, setInitialized] = useState("");
  const order = useQuery({
    queryKey: ["admin", "order", orderId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_order", { _order: orderId });
      if (error !== null) {
        throw new Error(error.message);
      }
      return adminOrderDetailSchema.parse(data);
    },
  });
  useEffect(() => {
    if (order.data !== undefined && initialized !== order.data.order.updated_at) {
      setNextStatus(order.data.order.status);
      setFee(order.data.order.delivery_fee?.toString() ?? "");
      setTaxExempt(order.data.order.tax_exempt);
      setInitialized(order.data.order.updated_at);
    }
  }, [order.data, initialized]);
  const invalidate = async (): Promise<void> => {
    await client.invalidateQueries({ queryKey: ["admin"] });
  };
  const save = useMutation({
    mutationFn: async () => {
      if (order.data === undefined) {
        return;
      }
      const args = {
        _order: orderId,
        _expected_updated_at: order.data.order.updated_at,
        _status: nextStatus,
        _tax_exempt: taxExempt,
        _comment: comment,
      };
      const { error } =
        fee.trim() === ""
          ? await supabase.rpc("admin_update_order", args)
          : await supabase.rpc("admin_update_order", { ...args, _delivery_fee: Number(fee) });
      if (error !== null) {
        throw new Error(error.message);
      }
      setComment("");
    },
    onSuccess: invalidate,
  });
  const payment = useMutation({
    mutationFn: async () => {
      if (order.data === undefined) {
        return;
      }
      const { error } = await supabase.rpc("admin_record_payment", {
        _order: orderId,
        _expected_updated_at: order.data.order.updated_at,
        _amount: Number(amount),
        _method: method,
        _reference: reference,
        _note: "",
      });
      if (error !== null) {
        throw new Error(error.message);
      }
      setAmount("");
      setReference("");
    },
    onSuccess: invalidate,
  });
  if (order.data === undefined) {
    return <p>{order.isError ? errorMessage(order.error) : t("Loading…")}</p>;
  }
  const current = order.data;
  const o = current.order;
  return (
    <>
      <PageHeader
        title={o.order_number}
        description={`${o.customer_snapshot.contact_person} · ${dateTime(o.created_at)}`}
        actions={
          <Link to="/admin/orders" className={ghostButtonClass}>
            {t("Back to orders")}
          </Link>
        }
      />
      {[save, payment].map((mutation, index) =>
        mutation.isError ? (
          <p key={index} className="mb-3 rounded bg-red-50 p-3 text-sm text-red-700">
            {errorMessage(mutation.error)}
          </p>
        ) : null,
      )}
      {save.isSuccess ? <p className="mb-3 text-sm text-emerald-700">{t("Saved.")}</p> : null}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-4">
          <Panel className="overflow-x-auto">
            <h2 className="mb-3 font-semibold">{t("Order items")}</h2>
            <table className="w-full min-w-[760px] text-xs">
              <thead>
                <tr className="text-left text-slate-500">
                  <th>{t("Product")}</th>
                  <th>{t("Quantity")}</th>
                  <th>{t("Selling price")}</th>
                  <th>{t("Net price")}</th>
                  <th>{t("VAT")}</th>
                  <th>{t("Total")}</th>
                  <th>{t("Expected gross profit")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {current.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 font-medium">
                      {item.product_name}
                      <span className="block font-normal text-slate-500">
                        {item.model} · {item.sku}
                      </span>
                    </td>
                    <td>{num(item.quantity)}</td>
                    <td>{money(item.selling_price)}</td>
                    <td>{money(item.net_selling_price)}</td>
                    <td>{money(item.vat_amount)}</td>
                    <td>{money(item.line_total)}</td>
                    <td>
                      {item.expected_gross_profit === null
                        ? "—"
                        : money(item.expected_gross_profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Order activity")}</h2>
            <ol className="grid gap-2 text-sm">
              {current.events.map((event) => (
                <li key={event.id} className="border-l-2 border-slate-200 pl-3">
                  <strong>
                    {event.to_status === null ? status(event.event_type) : status(event.to_status)}
                  </strong>
                  <span className="ml-2 text-slate-500">{dateTime(event.created_at)}</span>
                </li>
              ))}
            </ol>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Internal comments")}</h2>
            {current.comments.map((item) => (
              <p key={item.id} className="mb-2 rounded bg-slate-50 p-3 text-sm">
                {item.comment}
                <span className="block text-xs text-slate-500">{dateTime(item.created_at)}</span>
              </p>
            ))}
          </Panel>
        </div>
        <div className="grid content-start gap-4">
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Order management")}</h2>
            <label className="mb-3 grid gap-1 text-xs">
              {t("Status")}
              <select
                className={inputClass}
                value={nextStatus}
                onChange={(event) => {
                  setNextStatus(event.target.value);
                }}
              >
                {orderStatuses.map((value) => (
                  <option key={value} value={value}>
                    {status(value)}
                  </option>
                ))}
              </select>
            </label>
            <label className="mb-3 grid gap-1 text-xs">
              {t("Delivery fee override")}
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                value={fee}
                disabled={!["new", "under_review"].includes(o.status)}
                onChange={(event) => {
                  setFee(event.target.value);
                }}
                placeholder={t("Delivery fee to be confirmed")}
              />
            </label>
            <label className="mb-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={taxExempt}
                disabled={!["new", "under_review"].includes(o.status)}
                onChange={(event) => {
                  setTaxExempt(event.target.checked);
                }}
              />
              {t("VAT-exempt transaction")}
            </label>
            <label className="mb-3 grid gap-1 text-xs">
              {t("Internal comment")}
              <textarea
                className={`${inputClass} h-20 py-2`}
                value={comment}
                maxLength={2000}
                onChange={(event) => {
                  setComment(event.target.value);
                }}
              />
            </label>
            <button
              type="button"
              className={buttonClass}
              disabled={save.isPending}
              onClick={() => {
                save.mutate();
              }}
            >
              {t("Save order")}
            </button>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Order totals")}</h2>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt>{t("Net total")}</dt>
              <dd className="text-right">{money(o.net_total)}</dd>
              <dt>{t("VAT")}</dt>
              <dd className="text-right">{money(o.vat_total)}</dd>
              <dt>{t("Total")}</dt>
              <dd className="text-right font-bold">{money(o.grand_total)}</dd>
              <dt>{t("Paid total")}</dt>
              <dd className="text-right">{money(o.paid_total)}</dd>
              <dt>{t("Expected gross profit")}</dt>
              <dd className="text-right">
                {o.expected_gross_profit === null ? "—" : money(o.expected_gross_profit)}
              </dd>
            </dl>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Record payment")}</h2>
            <label className="mb-2 grid gap-1 text-xs">
              {t("Amount")}
              <input
                className={inputClass}
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                }}
              />
            </label>
            <label className="mb-2 grid gap-1 text-xs">
              {t("Payment method")}
              <input
                className={inputClass}
                value={method}
                maxLength={100}
                onChange={(event) => {
                  setMethod(event.target.value);
                }}
              />
            </label>
            <label className="mb-2 grid gap-1 text-xs">
              {t("Reference")}
              <input
                className={inputClass}
                value={reference}
                maxLength={200}
                onChange={(event) => {
                  setReference(event.target.value);
                }}
              />
            </label>
            <button
              type="button"
              className={ghostButtonClass}
              disabled={payment.isPending || Number(amount) <= 0}
              onClick={() => {
                payment.mutate();
              }}
            >
              {t("Record payment")}
            </button>
            {current.payments.map((item) => (
              <p key={item.id} className="mt-2 text-xs">
                {money(item.amount)} · {item.method} · {dateTime(item.created_at)}
              </p>
            ))}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Customer and delivery")}</h2>
            <p className="text-sm">
              {o.customer_snapshot.contact_person}
              <br />
              {o.customer_snapshot.email}
              <br />
              {o.customer_snapshot.phone}
            </p>
            {o.customer_type === "company" ? (
              <p className="mt-2 text-sm">
                {o.customer_snapshot.company_name} · {o.customer_snapshot.company_id}
              </p>
            ) : null}
            <p className="mt-3 text-sm">
              {o.delivery_method === "pickup"
                ? t("Self-pickup")
                : `${o.delivery_snapshot.city} ${o.delivery_snapshot.region} ${o.delivery_snapshot.address}`}
            </p>
            {o.customer_comment === "" ? null : (
              <p className="mt-3 rounded bg-slate-50 p-2 text-sm">{o.customer_comment}</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
