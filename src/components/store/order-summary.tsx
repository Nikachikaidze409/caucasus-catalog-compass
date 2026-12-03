import type { ReactElement } from "react";
import type { CartQuote } from "@/lib/commerce";
import { commerceCopy, fillCommerce } from "@/lib/commerce-copy";
import { formatPrice } from "@/lib/store";
import type { Locale } from "@/lib/store";

export function OrderSummaryView({
  quote,
  locale,
}: Readonly<{ quote: CartQuote; locale: Locale }>): ReactElement {
  const text = commerceCopy[locale];
  return (
    <aside className="cet-order-summary" aria-label={text.orderSummary}>
      <h2>{text.orderSummary}</h2>
      <dl>
        <div>
          <dt>{text.subtotal}</dt>
          <dd>{formatPrice(quote.subtotal, locale)}</dd>
        </div>
        {quote.discount_total > 0 ? (
          <div>
            <dt>{text.discount}</dt>
            <dd>−{formatPrice(quote.discount_total, locale)}</dd>
          </div>
        ) : null}
        <div>
          <dt>{text.deliveryFee}</dt>
          <dd>
            {quote.delivery_method === "pickup"
              ? text.free
              : quote.delivery_fee === null
                ? text.deliveryToConfirm
                : formatPrice(quote.delivery_fee, locale)}
          </dd>
        </div>
        <div>
          <dt>{text.amountExcludingVat}</dt>
          <dd>{formatPrice(quote.net_total, locale)}</dd>
        </div>
        <div>
          <dt>{fillCommerce(text.vat, { rate: quote.vat_rate })}</dt>
          <dd>{formatPrice(quote.vat_total, locale)}</dd>
        </div>
        <div className="cet-order-grand">
          <dt>{text.totalIncludingVat}</dt>
          <dd>{formatPrice(quote.grand_total, locale)}</dd>
        </div>
      </dl>
    </aside>
  );
}
