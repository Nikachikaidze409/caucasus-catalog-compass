import { useState } from "react";
import { z } from "zod";
import type { ReactElement } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LogOut, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getProfile, updateProfile, profileSchema } from "@/lib/profile.functions";
import { copy, formatPrice } from "@/lib/store";
import type { Locale } from "@/lib/store";
import { orderListSchema } from "@/lib/commerce";
import { commerceCopy, orderStatusCopy } from "@/lib/commerce-copy";
import { PasswordSection } from "@/components/store/password-section";

const addressFormSchema = z.object({
  label: z.string().trim().max(100),
  contact_person: z.string().trim().min(2).max(200),
  phone: z.string().trim().min(5).max(40),
  city: z.string().trim().min(2).max(100),
  region: z.string().trim().max(100),
  address: z.string().trim().min(3).max(500),
});

export const profileOptions = queryOptions({
  queryKey: ["cet-profile"],
  queryFn: () => getProfile(),
});
export function AccountPage({ locale }: { locale: Locale }): ReactElement {
  const { data, refetch } = useSuspenseQuery(profileOptions);
  const text = copy[locale];
  const commerce = commerceCopy[locale];
  const update = useServerFn(updateProfile);
  const navigate = useNavigate();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [addressOpen, setAddressOpen] = useState(false);
  const orders = useQuery({
    queryKey: ["my-orders"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.rpc("my_orders");
      if (error !== null) {
        throw new Error(error.message);
      }
      return orderListSchema.parse(rows);
    },
  });
  const addresses = useQuery({
    queryKey: ["my-addresses"],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("customer_addresses")
        .select("*")
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });
      if (error !== null) {
        throw new Error(error.message);
      }
      return rows;
    },
  });
  async function submit(form: FormData): Promise<void> {
    setBusy(true);
    try {
      await update({ data: profileSchema.parse(Object.fromEntries(form)) });
      await refetch();
      setFeedback(text.saved);
    } catch {
      setFeedback(text.error);
    } finally {
      setBusy(false);
    }
  }
  async function logout(): Promise<void> {
    await client.cancelQueries();
    client.clear();
    const { error } = await supabase.auth.signOut();
    if (error === null) {
      await navigate({ to: "/$locale/auth", params: { locale }, replace: true });
    } else {
      setFeedback(text.error);
    }
  }
  async function addAddress(form: FormData): Promise<void> {
    setBusy(true);
    const { data: session } = await supabase.auth.getSession();
    const userId = session.session?.user.id;
    if (userId === undefined) {
      setFeedback(text.error);
      setBusy(false);
      return;
    }
    const parsed = addressFormSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) {
      setFeedback(commerce.invalidCheckout);
      setBusy(false);
      return;
    }
    const { error } = await supabase
      .from("customer_addresses")
      .insert({ ...parsed.data, user_id: userId });
    if (error === null) {
      setAddressOpen(false);
      setFeedback(text.saved);
      await addresses.refetch();
    } else {
      setFeedback(text.error);
    }
    setBusy(false);
  }
  async function deleteAddress(id: string): Promise<void> {
    const { error } = await supabase.from("customer_addresses").delete().eq("id", id);
    if (error === null) {
      await addresses.refetch();
    }
  }
  return (
    <div className="cet-container cet-account-dashboard">
      <div className="cet-account-heading">
        <h1>{text.profile}</h1>
        <Button
          variant="outline"
          className="gap-2"
          disabled={busy}
          onClick={() => {
            void logout();
          }}
        >
          <LogOut size={16} />
          {text.logout}
        </Button>
      </div>
      {feedback === "" ? null : (
        <p className="cet-feedback" role="status">
          {feedback}
        </p>
      )}
      {data.account_type === "company" ? (
        <p className="cet-feedback">
          {data.corporate_approved ? commerce.companyApproved : commerce.companyApprovalPending}
        </p>
      ) : null}
      <section className="cet-account-section">
        <h2>{text.profile}</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(event.currentTarget));
          }}
        >
          <div className="cet-form-row">
            <label className="cet-field">
              {text.firstName}
              <input name="first_name" defaultValue={data.first_name} required maxLength={100} />
            </label>
            <label className="cet-field">
              {text.lastName}
              <input name="last_name" defaultValue={data.last_name} required maxLength={100} />
            </label>
          </div>
          <label className="cet-field">
            {text.phone}
            <input
              name="phone"
              type="tel"
              defaultValue={data.phone}
              required
              minLength={5}
              maxLength={40}
            />
          </label>
          <label className="cet-field">
            {text.address}
            <input name="address" defaultValue={data.address} maxLength={500} />
          </label>
          {data.account_type === "company" ? (
            <>
              <label className="cet-field">
                {text.companyName}
                <input name="company_name" defaultValue={data.company_name} required />
              </label>
              <label className="cet-field">
                {text.companyId}
                <input name="company_id" defaultValue={data.company_id} required />
              </label>
            </>
          ) : (
            <>
              <input type="hidden" name="company_name" value="" />
              <input type="hidden" name="company_id" value="" />
            </>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "…" : text.save}
          </Button>
        </form>
      </section>
      <PasswordSection locale={locale} />
      <section className="cet-account-section">
        <div className="cet-section-heading">
          <h2>{commerce.myOrders}</h2>
        </div>
        {orders.data?.length === 0 ? (
          <p className="cet-detail-description">{commerce.noOrders}</p>
        ) : null}
        <div className="cet-order-list">
          {orders.data?.map((order) => (
            <Link
              key={order.id}
              to="/$locale/orders/$orderId"
              params={{ locale, orderId: order.id }}
            >
              <span>
                <strong>{order.order_number}</strong>
                <small>
                  {new Intl.DateTimeFormat(
                    locale === "en" ? "en-GB" : locale === "ka" ? "ka-GE" : "ru-RU",
                  ).format(new Date(order.created_at))}{" "}
                  · {order.item_count} {commerce.items}
                </small>
              </span>
              <span>{orderStatusCopy[locale][order.status]}</span>
              <strong>{formatPrice(order.grand_total, locale)}</strong>
            </Link>
          ))}
        </div>
      </section>
      <section className="cet-account-section">
        <div className="cet-section-heading">
          <h2>{commerce.addresses}</h2>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setAddressOpen(!addressOpen);
            }}
          >
            {commerce.addAddress}
          </Button>
        </div>
        {addressOpen ? (
          <form
            className="cet-address-form"
            onSubmit={(event) => {
              event.preventDefault();
              void addAddress(new FormData(event.currentTarget));
            }}
          >
            <label className="cet-field">
              {commerce.addressLabel}
              <input name="label" maxLength={100} />
            </label>
            <div className="cet-form-row">
              <label className="cet-field">
                {commerce.contactPerson}
                <input
                  name="contact_person"
                  required
                  defaultValue={`${data.first_name} ${data.last_name}`.trim()}
                />
              </label>
              <label className="cet-field">
                {text.phone}
                <input name="phone" required defaultValue={data.phone} />
              </label>
            </div>
            <div className="cet-form-row">
              <label className="cet-field">
                {commerce.city}
                <input name="city" required />
              </label>
              <label className="cet-field">
                {commerce.region}
                <input name="region" />
              </label>
            </div>
            <label className="cet-field">
              {commerce.deliveryAddress}
              <textarea name="address" required minLength={3} />
            </label>
            <Button type="submit" disabled={busy}>
              {commerce.saveAddress}
            </Button>
          </form>
        ) : null}
        {addresses.data?.length === 0 ? (
          <p className="cet-detail-description">{commerce.noAddresses}</p>
        ) : null}
        <div className="cet-address-grid">
          {addresses.data?.map((address) => (
            <article key={address.id}>
              <strong>{address.label || address.city}</strong>
              <p>
                {address.contact_person}
                <br />
                {address.phone}
                <br />
                {address.city}, {address.region}
                <br />
                {address.address}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={commerce.deleteAddress}
                onClick={() => {
                  void deleteAddress(address.id);
                }}
              >
                <Trash2 />
              </Button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
