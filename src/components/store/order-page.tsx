import { useState } from "react";
import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/store/cart";
import { supabase } from "@/integrations/supabase/client";
import { cartInputSchema, cartQuoteSchema, customerOrderSchema } from "@/lib/commerce";
import { commerceCopy, fillCommerce, orderStatusCopy } from "@/lib/commerce-copy";
import { formatPrice } from "@/lib/store";
import type { Locale } from "@/lib/store";

export function OrderPage({
  locale,
  orderId,
}: Readonly<{ locale: Locale; orderId: string }>): ReactElement {
  const text = commerceCopy[locale];
  const { addMany } = useCart();
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const order = useQuery({
    queryKey: ["my-order", orderId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_order", { _order: orderId });
      if (error !== null) {
        throw new Error(error.message);
      }
      return customerOrderSchema.parse(data);
    },
  });
  async function reorder(): Promise<void> {
    if (order.data === undefined) {
      return;
    }
    setBusy(true);
    try {
      const items = cartInputSchema.parse(
        order.data.items.flatMap((item) =>
          item.product_id === null
            ? []
            : [{ product_id: item.product_id, quantity: item.quantity }],
        ),
      );
      const { data, error } = await supabase.rpc("quote_cart", {
        _items: items,
        _locale: locale,
        _delivery_method: "pickup",
        _city: "",
        _region: "",
      });
      if (error !== null) {
        throw new Error(error.message);
      }
      const quote = cartQuoteSchema.parse(data);
      let count = 0;
      let changed = false;
      for (const item of quote.items) {
        const historical = order.data.items.find((line) => line.product_id === item.product_id);
        if (historical !== undefined && historical.selling_price !== item.unit_price) {
          changed = true;
        }
        if (item.available) {
          count += 1;
        } else {
          changed = true;
        }
      }
      await addMany(
        quote.items
          .filter((item) => item.available)
          .map((item) => ({ product_id: item.product_id, quantity: item.quantity })),
      );
      setFeedback(
        `${fillCommerce(text.reorderAdded, { count })}${changed ? ` ${text.reorderChanged}` : ""}`,
      );
    } catch {
      setFeedback(text.orderError);
    } finally {
      setBusy(false);
    }
  }
  if (order.data === undefined) {
    return (
      <div className="cet-container cet-empty">
        <h1>{text.orderDetails}</h1>
        <p>{order.isError ? text.orderError : "…"}</p>
      </div>
    );
  }
  const current = order.data;
  const summary = current.order;
  return (
    <div className="cet-container">
      <div className="cet-order-heading">
        <div>
          <p className="cet-eyebrow">{text.order}</p>
          <h1 className="cet-page-title">{summary.order_number}</h1>
          <p>{orderStatusCopy[locale][summary.status]}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => {
            void reorder();
          }}
        >
          {text.reorder}
        </Button>
      </div>
      {feedback === "" ? null : (
        <p className="cet-feedback" role="status">
          {feedback}
        </p>
      )}
      <div className="cet-commerce-grid">
        <div className="grid gap-5">
          <section className="cet-cart-lines">
            {current.items.map((item) => (
              <article key={item.id} className="cet-cart-line">
                <img src={item.image_url} alt={item.product_name} />
                <div>
                  <strong>{item.product_name}</strong>
                  <p className="cet-detail-description">
                    {item.model} · {item.sku}
                  </p>
                  <p>
                    {item.quantity} × {formatPrice(item.selling_price, locale)}
                  </p>
                </div>
                <span />
                <strong>{formatPrice(item.line_total, locale)}</strong>
                <span />
              </article>
            ))}
          </section>
          <section className="cet-order-panel">
            <h2>{text.orderTimeline}</h2>
            <ol className="cet-timeline">
              {current.events.map((event) => (
                <li key={event.id}>
                  <strong>
                    {event.to_status === null
                      ? event.event_type === "payment_recorded"
                        ? text.paymentEvent
                        : text.updatedEvent
                      : orderStatusCopy[locale][event.to_status]}
                  </strong>
                  <time>
                    {new Intl.DateTimeFormat(
                      locale === "en" ? "en-GB" : locale === "ka" ? "ka-GE" : "ru-RU",
                      { dateStyle: "medium", timeStyle: "short" },
                    ).format(new Date(event.created_at))}
                  </time>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="cet-order-summary">
          <h2>{text.orderSummary}</h2>
          <dl>
            <div>
              <dt>{text.subtotal}</dt>
              <dd>{formatPrice(summary.subtotal, locale)}</dd>
            </div>
            <div>
              <dt>{text.deliveryFee}</dt>
              <dd>
                {summary.delivery_method === "pickup"
                  ? text.free
                  : summary.delivery_fee === null
                    ? text.deliveryToConfirm
                    : formatPrice(summary.delivery_fee, locale)}
              </dd>
            </div>
            <div>
              <dt>{text.amountExcludingVat}</dt>
              <dd>{formatPrice(summary.net_total, locale)}</dd>
            </div>
            <div>
              <dt>{fillCommerce(text.vat, { rate: summary.vat_rate })}</dt>
              <dd>{formatPrice(summary.vat_total, locale)}</dd>
            </div>
            <div className="cet-order-grand">
              <dt>{text.totalIncludingVat}</dt>
              <dd>{formatPrice(summary.grand_total, locale)}</dd>
            </div>
          </dl>
          <p className="cet-detail-description">{text.pricingSnapshot}</p>
          <h2>{text.deliveryDetails}</h2>
          <p>
            {summary.delivery_method === "pickup"
              ? text.pickup
              : `${summary.delivery.city} ${summary.delivery.region} ${summary.delivery.address}`}
          </p>
          <h2>{text.customerDetails}</h2>
          <p>
            {summary.customer.contact_person}
            <br />
            {summary.customer.email}
            <br />
            {summary.customer.phone}
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to="/$locale/account" params={{ locale }}>
              {text.myOrders}
            </Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
