import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAdminI18n } from "@/components/admin/admin-i18n";
import type { AdminKey } from "@/lib/admin-i18n";
import {
  PageHeader,
  Panel,
  buttonClass,
  ghostButtonClass,
  inputClass,
} from "@/components/admin/admin-shell";
import { loadRates, translationsSchema } from "@/lib/admin-data";
import type { Translations } from "@/lib/admin-data";
import type { Tables } from "@/integrations/supabase/types";
import { ProductGallery } from "@/components/admin/product-gallery";
import { computePricing, suggestRetailPrice } from "@/lib/pricing";
import { netFromGross } from "@/lib/commerce";

export const Route = createFileRoute("/admin/products/$productId")({
  head: () => ({
    meta: [
      { title: "CET — Product editor" },
      {
        name: "description",
        content: "Manage CET product images, translations and selling prices.",
      },
      { property: "og:title", content: "CET — Product editor" },
      {
        property: "og:description",
        content: "Manage CET product images, translations and selling prices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProductEditor,
});

interface Draft {
  title: string;
  specs: string;
  category_id: string;
  retail_price: string;
  promo_price: string;
  corporate_price: string;
  additional_costs: string;
  weight_kg: string;
  length_cm: string;
  width_cm: string;
  height_cm: string;
  preferred_supplier_id: string;
  image_url: string;
  translations: Translations;
}
const locales: ReadonlyArray<readonly ["ka" | "en" | "ru", AdminKey]> = [
  ["ka", "Georgian"],
  ["en", "English"],
  ["ru", "Russian"],
];
function toDraft(p: Readonly<Tables<"products">>): Draft {
  return {
    title: p.title,
    specs: p.specs,
    category_id: p.category_id ?? "",
    retail_price: p.retail_price === null ? "" : String(p.retail_price),
    promo_price: p.promo_price === null ? "" : String(p.promo_price),
    corporate_price: p.corporate_price === null ? "" : String(p.corporate_price),
    additional_costs: String(p.additional_costs),
    weight_kg: p.weight_kg === null ? "" : String(p.weight_kg),
    length_cm: p.length_cm === null ? "" : String(p.length_cm),
    width_cm: p.width_cm === null ? "" : String(p.width_cm),
    height_cm: p.height_cm === null ? "" : String(p.height_cm),
    preferred_supplier_id: p.preferred_supplier_id ?? "",
    image_url: p.image_url,
    translations: translationsSchema.parse(p.translations),
  };
}
function parseNumber(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

const namesSchema = z.object({ ka: z.string(), en: z.string() });

function ProductEditor(): React.ReactNode {
  const { productId } = Route.useParams();
  const client = useQueryClient();
  const { t, locale, num, date, status, errorMessage } = useAdminI18n();
  const show = (value: number | null): string => (value === null ? "—" : num(value));
  const product = useQuery({
    queryKey: ["admin", "product", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", productId)
        .single();
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
  const offers = useQuery({
    queryKey: ["admin", "product-offers", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("supplier_products")
        .select(
          "id,supplier_id,name,purchase_price,promo_price,currency,stock,updated_at,missing_since,source_url,suppliers(legal_name,payment_terms,delivery_terms)",
        )
        .eq("master_product_id", productId);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
  const locks = useQuery({
    queryKey: ["admin", "locks", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("field_ownership")
        .select("*")
        .eq("product_id", productId);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id,slug,names,parent_id")
        .order("position");
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
  const rates = useQuery({ queryKey: ["admin", "rates"], queryFn: loadRates });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [target, setTarget] = useState("20");
  useEffect(() => {
    if (product.data !== undefined) {
      setDraft(toDraft(product.data));
    }
  }, [product.data]);
  const invalidate = async (): Promise<void> => {
    await client.invalidateQueries({ queryKey: ["admin"] });
  };

  const save = useMutation({
    mutationFn: async () => {
      const p = product.data;
      if (draft === null || p === undefined) {
        return;
      }
      const update = {
        title: draft.title.trim(),
        specs: draft.specs,
        category_id: draft.category_id === "" ? null : draft.category_id,
        retail_price: parseNumber(draft.retail_price),
        promo_price: parseNumber(draft.promo_price),
        corporate_price: parseNumber(draft.corporate_price),
        additional_costs: parseNumber(draft.additional_costs) ?? 0,
        weight_kg: parseNumber(draft.weight_kg),
        length_cm: parseNumber(draft.length_cm),
        width_cm: parseNumber(draft.width_cm),
        height_cm: parseNumber(draft.height_cm),
        preferred_supplier_id:
          draft.preferred_supplier_id === "" ? null : draft.preferred_supplier_id,
        translations: draft.translations,
      };
      if (update.title === "") {
        throw new Error(t("Title is required"));
      }
      if (update.retail_price !== null && update.retail_price <= 0) {
        throw new Error(t("Selling price must be positive"));
      }
      const { error } = await supabase.rpc("save_product", {
        _product: productId,
        _expected_updated_at: p.updated_at,
        _data: update,
      });
      if (error !== null) {
        throw new Error(error.message);
      }
    },
    onSuccess: invalidate,
  });
  const unlock = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("field_ownership")
        .update({ locked: false, owner: "supplier" })
        .eq("id", id);
      if (error !== null) {
        throw new Error(error.message);
      }
    },
    onSuccess: invalidate,
  });
  const publish = useMutation({
    mutationFn: async (on: boolean) => {
      const { error } = on
        ? await supabase.rpc("publish_master_product", { _product: productId })
        : await supabase.rpc("unpublish_master_product", { _product: productId });
      if (error !== null) {
        throw new Error(error.message);
      }
    },
    onSuccess: invalidate,
  });

  if (draft === null || product.data === undefined) {
    return (
      <p className="text-sm text-slate-500">
        {product.isError ? errorMessage(product.error) : t("Loading…")}
      </p>
    );
  }
  const rateOf = (currency: string): number => rates.data?.[currency] ?? 0;
  const preferred =
    offers.data?.find((offer) => offer.supplier_id === draft.preferred_supplier_id) ??
    offers.data?.[0];
  const pricing = computePricing({
    purchasePrice: preferred?.purchase_price ?? null,
    promoPurchasePrice: preferred?.promo_price ?? null,
    exchangeRate: rateOf(preferred?.currency ?? "GEL"),
    additionalCosts: parseNumber(draft.additional_costs) ?? 0,
    retailPrice: parseNumber(draft.retail_price),
  });
  const suggestion =
    pricing.totalCost === null ? null : suggestRetailPrice(pricing.totalCost, Number(target));
  const lowest = Math.min(
    ...(offers.data ?? []).map(
      (offer) =>
        (offer.promo_price ?? offer.purchase_price ?? Infinity) * rateOf(offer.currency) ||
        Infinity,
    ),
  );
  const set = (patch: Partial<Draft>): void => {
    setDraft({ ...draft, ...patch });
  };
  const field = (
    label: AdminKey,
    key:
      | "title"
      | "retail_price"
      | "promo_price"
      | "corporate_price"
      | "additional_costs"
      | "weight_kg"
      | "length_cm"
      | "width_cm"
      | "height_cm",
    type = "text",
  ): React.ReactNode => (
    <label className="grid gap-1 text-xs font-medium text-slate-600">
      {t(label)}
      <input
        className={inputClass}
        type={type}
        step="0.01"
        value={draft[key]}
        onChange={(event) => {
          set({ [key]: event.target.value });
        }}
      />
    </label>
  );

  return (
    <>
      <PageHeader
        title={product.data.title}
        description={`${product.data.brand} · ${product.data.model} · ${status(product.data.status)}`}
        actions={
          <>
            <button
              type="button"
              className={buttonClass}
              disabled={save.isPending}
              onClick={() => {
                save.mutate();
              }}
            >
              {t("Save changes")}
            </button>
            {product.data.status === "published" ? (
              <button
                type="button"
                className={ghostButtonClass}
                onClick={() => {
                  if (window.confirm(t("Unpublish this product from the store?"))) {
                    publish.mutate(false);
                  }
                }}
              >
                {t("Unpublish")}
              </button>
            ) : (
              <button
                type="button"
                className={ghostButtonClass}
                disabled={publish.isPending}
                onClick={() => {
                  publish.mutate(true);
                }}
              >
                {t("Publish to store")}
              </button>
            )}
          </>
        }
      />
      {[save, publish, unlock].map((mutation, index) =>
        mutation.isError ? (
          <p key={index} className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {errorMessage(mutation.error)}
          </p>
        ) : null,
      )}
      {save.isSuccess ? (
        <p className="mb-3 text-sm text-emerald-700">
          {t("Saved. Manually edited fields are now locked against supplier imports.")}
        </p>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-4">
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Product")}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {field("Internal title", "title")}
              <label className="grid gap-1 text-xs font-medium text-slate-600">
                {t("Category")}
                <select
                  className={inputClass}
                  value={draft.category_id}
                  onChange={(event) => {
                    set({ category_id: event.target.value });
                  }}
                >
                  <option value="">{t("Choose…")}</option>
                  {categories.data?.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.parent_id === null ? "" : "— "}
                      {namesSchema.parse(cat.names)[locale]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="mt-3 grid gap-1 text-xs font-medium text-slate-600">
              {t("Technical specifications (from supplier — verify before publishing)")}
              <textarea
                className={`${inputClass} h-20 py-2`}
                value={draft.specs}
                onChange={(event) => {
                  set({ specs: event.target.value });
                }}
              />
            </label>
          </Panel>
          <Panel>
            <h2 className="mb-1 font-semibold">{t("Translations")}</h2>
            <p className="mb-3 text-xs text-slate-500">
              {t(
                "Only approved languages are shown to customers. Georgian must be approved before publishing.",
              )}
            </p>
            <div className="grid gap-3 lg:grid-cols-3">
              {locales.map(([loc, label]) => {
                const tr = draft.translations[loc];
                const put = (patch: Partial<typeof tr>): void => {
                  set({ translations: { ...draft.translations, [loc]: { ...tr, ...patch } } });
                };
                return (
                  <div
                    key={loc}
                    className="grid content-start gap-2 rounded-md border border-slate-200 p-3"
                  >
                    <p className="text-xs font-bold uppercase">{t(label)}</p>
                    <input
                      className={inputClass}
                      placeholder={t("Title")}
                      aria-label={`${t(label)} — ${t("Title")}`}
                      lang={loc}
                      value={tr.title}
                      onChange={(event) => {
                        put({ title: event.target.value, approved: false });
                      }}
                    />
                    <textarea
                      className={`${inputClass} h-24 py-2`}
                      placeholder={t("Description")}
                      aria-label={`${t(label)} — ${t("Description")}`}
                      lang={loc}
                      value={tr.description}
                      onChange={(event) => {
                        put({ description: event.target.value, approved: false });
                      }}
                    />
                    <input
                      className={inputClass}
                      placeholder={t("SEO title")}
                      aria-label={`${t(label)} — ${t("SEO title")}`}
                      lang={loc}
                      value={tr.seo_title}
                      onChange={(event) => {
                        put({ seo_title: event.target.value });
                      }}
                    />
                    <input
                      className={inputClass}
                      placeholder={t("SEO description")}
                      aria-label={`${t(label)} — ${t("SEO description")}`}
                      lang={loc}
                      value={tr.seo_description}
                      onChange={(event) => {
                        put({ seo_description: event.target.value });
                      }}
                    />
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={tr.approved}
                        disabled={tr.title.trim() === ""}
                        onChange={(event) => {
                          put({ approved: event.target.checked });
                        }}
                      />
                      {t("Approved")}
                    </label>
                  </div>
                );
              })}
            </div>
          </Panel>
          <Panel className="overflow-x-auto">
            <h2 className="mb-3 font-semibold">{t("Supplier offers (private)")}</h2>
            <table className="w-full min-w-[720px] text-xs">
              <thead className="text-left uppercase text-slate-500">
                <tr>
                  <th className="py-2">{t("Supplier")}</th>
                  <th>{t("Purchase")}</th>
                  <th>{t("Promo")}</th>
                  <th>{t("Cost in GEL")}</th>
                  <th>{t("Stock")}</th>
                  <th>{t("Terms")}</th>
                  <th>{t("Updated")}</th>
                  <th>{t("Potential profit")}</th>
                  <th>{t("Preferred")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offers.data?.map((offer) => {
                  const cost =
                    (offer.promo_price ?? offer.purchase_price ?? 0) * rateOf(offer.currency);
                  const retail = parseNumber(draft.retail_price);
                  return (
                    <tr key={offer.id} className={cost === lowest ? "bg-emerald-50" : ""}>
                      <td className="py-2 font-medium">
                        {offer.suppliers.legal_name}
                        {offer.missing_since === null ? "" : t(" (not in latest file)")}
                      </td>
                      <td>
                        {show(offer.purchase_price)} {offer.currency}
                      </td>
                      <td>{show(offer.promo_price)}</td>
                      <td className="font-semibold">
                        {num(cost)}
                        {cost === lowest ? t(" · lowest") : ""}
                      </td>
                      <td>{offer.stock}</td>
                      <td>
                        {offer.suppliers.payment_terms} {offer.suppliers.delivery_terms}
                      </td>
                      <td>{date(offer.updated_at)}</td>
                      <td>
                        {retail === null
                          ? "—"
                          : num(
                              netFromGross(retail) -
                                cost -
                                (parseNumber(draft.additional_costs) ?? 0),
                            )}
                      </td>
                      <td>
                        <input
                          type="radio"
                          name="preferred"
                          aria-label={`${t("Preferred")}: ${offer.suppliers.legal_name}`}
                          checked={draft.preferred_supplier_id === offer.supplier_id}
                          onChange={() => {
                            set({ preferred_supplier_id: offer.supplier_id });
                          }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-500">
              {t("The preferred supplier is chosen manually and is never shown to customers.")}
            </p>
          </Panel>
        </div>
        <div className="grid content-start gap-4">
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Images")}</h2>
            <ProductGallery productId={productId} legacyUrl={draft.image_url} title={draft.title} />
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Pricing")}</h2>
            <div className="grid gap-3">
              {field("Retail selling price (₾)", "retail_price", "number")}
              {field("Promotional selling price (₾)", "promo_price", "number")}
              {field("Corporate selling price (₾)", "corporate_price", "number")}
              {field("Additional costs (₾)", "additional_costs", "number")}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-y-1 text-sm">
              <dt className="text-slate-500">{t("Purchase cost (GEL)")}</dt>
              <dd className="text-right tabular-nums">{show(pricing.purchaseCostGel)}</dd>
              <dt className="text-slate-500">{t("Total acquisition cost")}</dt>
              <dd className="text-right tabular-nums">{show(pricing.totalCost)}</dd>
              <dt className="text-slate-500">{t("Gross profit")}</dt>
              <dd className="text-right tabular-nums">{show(pricing.grossProfit)}</dd>
              <dt className="text-slate-500">{t("Markup")}</dt>
              <dd className="text-right tabular-nums">
                {pricing.markupPercent === null ? "—" : `${num(pricing.markupPercent, 1)}%`}
              </dd>
              <dt className="text-slate-500">{t("Gross margin")}</dt>
              <dd className="text-right tabular-nums">
                {pricing.marginPercent === null ? "—" : `${num(pricing.marginPercent, 1)}%`}
              </dd>
            </dl>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
              <label className="grid gap-1 text-xs font-medium text-slate-600">
                {t("Target margin %")}
                <input
                  className={inputClass}
                  type="number"
                  value={target}
                  onChange={(event) => {
                    setTarget(event.target.value);
                  }}
                />
              </label>
              <button
                type="button"
                className={ghostButtonClass}
                disabled={suggestion === null}
                onClick={() => {
                  if (suggestion !== null) {
                    set({ retail_price: String(suggestion) });
                  }
                }}
              >
                {t("Use {price}", { price: suggestion === null ? "—" : `${num(suggestion)} ₾` })}
              </button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {t("Suggestions never change the selling price until you save.")}
            </p>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-semibold">{t("Delivery measurements")}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {field("Weight (kg)", "weight_kg", "number")}
              {field("Length (cm)", "length_cm", "number")}
              {field("Width (cm)", "width_cm", "number")}
              {field("Height (cm)", "height_cm", "number")}
            </div>
          </Panel>
          <Panel>
            <h2 className="mb-2 font-semibold">{t("Field protection")}</h2>
            {locks.data?.length === 0 ? (
              <p className="text-xs text-slate-500">{t("No manually locked fields.")}</p>
            ) : null}
            <ul className="grid gap-1 text-xs">
              {locks.data?.map((lock) => (
                <li
                  key={lock.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"
                >
                  <span>
                    {lock.locked ? "🔒" : "🔓"} {status(lock.field)} · {status(lock.owner)} ·{" "}
                    {date(lock.updated_at)}
                  </span>
                  {lock.locked ? (
                    <button
                      type="button"
                      className="text-sky-700 underline"
                      onClick={() => {
                        unlock.mutate(lock.id);
                      }}
                    >
                      {t("Unlock")}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
