import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/store/cart";
import { OrderSummaryView } from "@/components/store/order-summary";
import { commerceCopy } from "@/lib/commerce-copy";
import { formatPrice } from "@/lib/store";
import type { Locale } from "@/lib/store";

export function CartPage({ locale }: Readonly<{ locale: Locale }>): ReactElement {
  const { items, quote, ready, setQuantity, remove } = useCart();
  const text = commerceCopy[locale];
  if (!ready) {
    return (
      <div className="cet-container cet-empty">
        <h1>{text.cart}</h1>
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="cet-container cet-empty">
        <h1>{text.cart}</h1>
        <p>{text.cartEmpty}</p>
        <Button asChild className="mt-5">
          <Link to="/$locale/products" params={{ locale }}>
            {text.continueShopping}
          </Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="cet-container">
      <h1 className="cet-page-title">{text.cart}</h1>
      <div className="cet-commerce-grid">
        <section className="cet-cart-lines">
          {(quote?.items ?? []).map((item) => (
            <article key={item.product_id} className="cet-cart-line">
              <Link to="/$locale/products/$slug" params={{ locale, slug: item.slug }}>
                <img src={item.image} alt={item.title} />
              </Link>
              <div className="min-w-0">
                <Link
                  to="/$locale/products/$slug"
                  params={{ locale, slug: item.slug }}
                  className="font-semibold"
                >
                  {item.title}
                </Link>
                <p className="cet-detail-description">
                  {item.brand} · {item.model}
                </p>
                <p className="text-sm">
                  {text.unitPrice}: <strong>{formatPrice(item.unit_price, locale)}</strong>
                </p>
                {item.discount > 0 ? (
                  <p className="text-xs">
                    {text.discount}: −{formatPrice(item.discount, locale)}
                  </p>
                ) : null}
                {item.available ? null : (
                  <p className="cet-stock-warning" role="alert">
                    {text.productUnavailable}
                  </p>
                )}
              </div>
              <div className="cet-quantity" aria-label={text.quantity}>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="−"
                  onClick={() => {
                    void setQuantity(item.product_id, item.quantity - 1);
                  }}
                >
                  <Minus />
                </Button>
                <input
                  aria-label={`${text.quantity}: ${item.title}`}
                  type="number"
                  min={1}
                  max={99}
                  value={item.quantity}
                  onChange={(event) => {
                    void setQuantity(item.product_id, Number(event.target.value));
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="+"
                  onClick={() => {
                    void setQuantity(item.product_id, item.quantity + 1);
                  }}
                >
                  <Plus />
                </Button>
              </div>
              <strong>{formatPrice(item.line_total, locale)}</strong>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${text.remove}: ${item.title}`}
                onClick={() => {
                  void remove(item.product_id);
                }}
              >
                <Trash2 />
              </Button>
            </article>
          ))}
          {quote === null ? <p>{text.orderError}</p> : null}
        </section>
        {quote === null ? null : (
          <div>
            <OrderSummaryView quote={quote} locale={locale} />
            <Button asChild size="lg" className="mt-4 w-full">
              <Link to="/$locale/checkout" params={{ locale }}>
                {text.checkout}
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
