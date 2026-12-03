import { useState } from "react";
import type { ReactElement } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/store/cart";
import { OrderSummaryView } from "@/components/store/order-summary";
import { getProfile } from "@/lib/profile.functions";
import { supabase } from "@/integrations/supabase/client";
import { cartQuoteSchema, checkoutSchema, orderCreatedSchema } from "@/lib/commerce";
import { commerceCopy } from "@/lib/commerce-copy";
import { copy } from "@/lib/store";
import type { Locale } from "@/lib/store";

export function CheckoutPage({ locale }: Readonly<{ locale: Locale }>): ReactElement {
  const { items, userId, ready, clear } = useCart();
  const text = commerceCopy[locale];
  const storeText = copy[locale];
  const navigate = useNavigate();
  const client = useQueryClient();
  const [method, setMethod] = useState<"delivery" | "pickup">("delivery");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [attempt] = useState(() => crypto.randomUUID());
  const profile = useQuery({
    queryKey: ["cet-profile"],
    queryFn: () => getProfile(),
    enabled: userId !== null,
  });
  const quote = useQuery({
    queryKey: ["checkout-quote", locale, items, method, city, region],
    enabled: items.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("quote_cart", {
        _items: items,
        _locale: locale,
        _delivery_method: method,
        _city: city,
        _region: region,
      });
      if (error !== null) {
        throw new Error(error.message);
      }
      return cartQuoteSchema.parse(data);
    },
  });
  if (!ready || (userId !== null && profile.isPending)) {
    return (
      <div className="cet-container cet-empty">
        <h1>{text.checkoutTitle}</h1>
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="cet-container cet-empty">
        <h1>{text.checkoutTitle}</h1>
        <p>{text.cartEmpty}</p>
        <Button asChild className="mt-5">
          <Link to="/$locale/products" params={{ locale }}>
            {text.continueShopping}
          </Link>
        </Button>
      </div>
    );
  }
  if (userId === null) {
    return (
      <div className="cet-container cet-empty">
        <h1>{text.checkoutTitle}</h1>
        <p>{text.signInToOrder}</p>
        <Button asChild className="mt-5">
          <Link to="/$locale/auth" params={{ locale }}>
            {text.signIn}
          </Link>
        </Button>
      </div>
    );
  }
  const data = profile.data;
  if (data === undefined) {
    return (
      <div className="cet-container cet-empty">
        <h1>{text.checkoutTitle}</h1>
        <p>{text.orderError}</p>
      </div>
    );
  }
  async function submit(form: FormData): Promise<void> {
    if (quote.data === undefined) {
      return;
    }
    setBusy(true);
    setFeedback("");
    try {
      const input = checkoutSchema.parse({
        contact_person: form.get("contact_person"),
        phone: form.get("phone"),
        email: form.get("email"),
        company_name: form.get("company_name") ?? "",
        company_id: form.get("company_id") ?? "",
        delivery_method: method,
        city,
        region,
        address: form.get("address") ?? "",
        comment: form.get("comment") ?? "",
        terms_accepted: form.get("terms_accepted") === "on",
      });
      const payload = {
        ...input,
        items: quote.data.items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
        })),
        delivery_fee: quote.data.delivery_fee,
        idempotency_key: attempt,
        locale,
      };
      const { data: result, error } = await supabase.rpc("create_order", { _payload: payload });
      if (error !== null) {
        throw new Error(error.message);
      }
      const parsed = orderCreatedSchema.parse(result);
      await clear();
      await client.invalidateQueries({ queryKey: ["my-orders"] });
      await navigate({ to: "/$locale/orders/$orderId", params: { locale, orderId: parsed.id } });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("PRICE_CHANGED")) {
        setFeedback(text.priceChanged);
        await quote.refetch();
      } else if (message.includes("PRODUCT_UNAVAILABLE")) {
        setFeedback(text.productUnavailable);
        await quote.refetch();
      } else if (message.includes("DELIVERY_CHANGED")) {
        setFeedback(text.deliveryChanged);
        await quote.refetch();
      } else if (message.includes("Terms")) {
        setFeedback(text.termsRequired);
      } else {
        setFeedback(text.orderError);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="cet-container">
      <h1 className="cet-page-title">{text.checkoutTitle}</h1>
      <div className="cet-commerce-grid">
        <form
          className="cet-checkout-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(event.currentTarget));
          }}
        >
          {feedback === "" ? null : (
            <p className="cet-feedback" role="alert">
              {feedback}
            </p>
          )}
          {data.account_type === "company" ? (
            <p className="cet-feedback">
              {quote.data?.corporate_pricing === true
                ? text.corporatePricing
                : text.corporatePending}
            </p>
          ) : null}
          <section>
            <h2>{text.contactInformation}</h2>
            <label className="cet-field">
              {text.contactPerson}
              <input
                name="contact_person"
                autoComplete="name"
                required
                minLength={2}
                maxLength={200}
                defaultValue={`${data.first_name} ${data.last_name}`.trim()}
              />
            </label>
            <div className="cet-form-row">
              <label className="cet-field">
                {storeText.email}
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  defaultValue={data.email}
                />
              </label>
              <label className="cet-field">
                {storeText.phone}
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  minLength={5}
                  defaultValue={data.phone}
                />
              </label>
            </div>
          </section>
          {data.account_type === "company" ? (
            <section>
              <h2>{text.companyInformation}</h2>
              <label className="cet-field">
                {storeText.companyName}
                <input name="company_name" required defaultValue={data.company_name} />
              </label>
              <label className="cet-field">
                {storeText.companyId}
                <input name="company_id" required defaultValue={data.company_id} />
              </label>
            </section>
          ) : null}
          <section>
            <h2>{text.deliveryMethod}</h2>
            <div className="cet-delivery-options">
              <label>
                <input
                  type="radio"
                  name="delivery_method"
                  value="delivery"
                  checked={method === "delivery"}
                  onChange={() => {
                    setMethod("delivery");
                  }}
                />
                {text.delivery}
              </label>
              <label>
                <input
                  type="radio"
                  name="delivery_method"
                  value="pickup"
                  checked={method === "pickup"}
                  onChange={() => {
                    setMethod("pickup");
                  }}
                />
                {text.pickup}
              </label>
            </div>
            {method === "delivery" ? (
              <>
                <div className="cet-form-row">
                  <label className="cet-field">
                    {text.city}
                    <input
                      name="city"
                      autoComplete="address-level2"
                      required
                      maxLength={100}
                      value={city}
                      onChange={(event) => {
                        setCity(event.target.value);
                      }}
                    />
                  </label>
                  <label className="cet-field">
                    {text.region}
                    <input
                      name="region"
                      maxLength={100}
                      value={region}
                      onChange={(event) => {
                        setRegion(event.target.value);
                      }}
                    />
                  </label>
                </div>
                <label className="cet-field">
                  {text.deliveryAddress}
                  <textarea
                    name="address"
                    required
                    minLength={3}
                    maxLength={500}
                    defaultValue={data.address}
                  />
                </label>
              </>
            ) : null}
          </section>
          <label className="cet-field">
            {text.customerComment}
            <textarea name="comment" maxLength={2000} />
          </label>
          <label className="cet-terms">
            <input type="checkbox" name="terms_accepted" required />
            {text.termsAccept}
          </label>
          <p className="cet-detail-description">{text.noOnlinePayment}</p>
          <Button type="submit" size="lg" disabled={busy || quote.data === undefined}>
            {busy ? text.submitting : text.submitOrder}
          </Button>
        </form>
        {quote.data === undefined ? null : <OrderSummaryView quote={quote.data} locale={locale} />}
      </div>
    </div>
  );
}
