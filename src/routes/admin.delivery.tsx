import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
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
import { commerceSettingsSchema, deliveryRuleSchema, emptyDeliveryRule } from "@/lib/commerce";
import type { DeliveryRule } from "@/lib/commerce";
import { z } from "zod";

export const Route = createFileRoute("/admin/delivery")({
  head: () => ({
    meta: [{ title: "CET — VAT and delivery settings" }, { name: "robots", content: "noindex" }],
  }),
  component: DeliveryPage,
});
type RuleDraft = ReturnType<typeof emptyDeliveryRule>;
const namesSchema = z.object({ ka: z.string(), en: z.string(), ru: z.string() });
function DeliveryPage(): React.ReactNode {
  const { t, errorMessage } = useAdminI18n();
  const client = useQueryClient();
  const [editing, setEditing] = useState<DeliveryRule | null>(null);
  const [creating, setCreating] = useState(false);
  const settings = useQuery({
    queryKey: ["admin", "commerce-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("website_settings")
        .select("value")
        .eq("key", "commerce_settings")
        .single();
      if (error !== null) {
        throw new Error(error.message);
      }
      return commerceSettingsSchema.parse(data.value);
    },
  });
  const rules = useQuery({
    queryKey: ["admin", "delivery-rules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("delivery_rules")
        .select("*")
        .order("priority", { ascending: false })
        .order("created_at");
      if (error !== null) {
        throw new Error(error.message);
      }
      return deliveryRuleSchema.array().parse(data);
    },
  });
  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id,names,parent_id")
        .order("position");
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  });
  return (
    <>
      <PageHeader
        title={t("VAT and delivery")}
        description={t(
          "Configure VAT-inclusive pricing and delivery rules throughout Georgia. Unmatched delivery is never assumed free.",
        )}
        actions={
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setCreating(true);
              setEditing(null);
            }}
          >
            {t("Add delivery rule")}
          </button>
        }
      />
      {settings.data === undefined ? null : (
        <CommerceSettings key={JSON.stringify(settings.data)} settings={settings.data} />
      )}
      {settings.isError ? (
        <Panel>
          <p className="text-red-700">{errorMessage(settings.error)}</p>
        </Panel>
      ) : null}
      <Panel>
        <h2 className="mb-2 font-semibold">{t("Delivery rules")}</h2>
        <p className="mb-4 text-xs text-slate-500">
          {t(
            "The highest priority rule whose customer, location, order value and every product condition match applies. Free-delivery thresholds use the product total including VAT.",
          )}
        </p>
        <div className="grid gap-3">
          {rules.data?.map((rule) => (
            <article key={rule.id} className="rounded-md border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{rule.name}</h3>
                  <p className="text-xs text-slate-500">
                    {t("Priority")}: {rule.priority} ·{" "}
                    {rule.customer_type === "all"
                      ? t("All customers")
                      : t(rule.customer_type === "company" ? "Company" : "Individual")}{" "}
                    · {rule.city || t("All cities")} · {rule.region || t("All regions")}
                  </p>
                </div>
                <button
                  type="button"
                  className={ghostButtonClass}
                  onClick={() => {
                    setEditing(rule);
                    setCreating(false);
                  }}
                >
                  {t("Edit")}
                </button>
              </div>
              <p className="mt-2 text-sm">
                {t("Fee")}: {rule.fee} ₾ ·{" "}
                {rule.free_above === null
                  ? t("No free-delivery threshold")
                  : t("Free above {amount} ₾", { amount: rule.free_above })}{" "}
                · {rule.active ? t("Active") : t("Inactive")}
              </p>
            </article>
          ))}
        </div>
        {rules.data?.length === 0 ? (
          <p className="text-sm text-slate-500">
            {t("No delivery rules configured. Delivery fees remain to be confirmed.")}
          </p>
        ) : null}
      </Panel>
      {(creating || editing !== null) && categories.data !== undefined ? (
        <RuleEditor
          key={editing?.id ?? "new"}
          rule={editing}
          categories={categories.data}
          close={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={async () => {
            await client.invalidateQueries({ queryKey: ["admin"] });
          }}
        />
      ) : null}
    </>
  );
}

function CommerceSettings({
  settings,
}: Readonly<{ settings: z.infer<typeof commerceSettingsSchema> }>): React.ReactNode {
  const { t, errorMessage } = useAdminI18n();
  const client = useQueryClient();
  const [draft, setDraft] = useState(settings);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("save_commerce_settings", { _settings: draft });
      if (error !== null) {
        throw new Error(error.message);
      }
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  return (
    <Panel className="mb-4 max-w-2xl">
      <h2 className="mb-3 font-semibold">{t("VAT settings")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs">
          {t("VAT rate (%)")}
          <input
            className={inputClass}
            type="number"
            min="0"
            max="100"
            step="0.001"
            value={draft.vat_rate}
            onChange={(event) => {
              setDraft({ ...draft, vat_rate: Number(event.target.value) });
            }}
          />
        </label>
        <label className="grid gap-1 text-xs">
          {t("Administrator new-order email")}
          <input
            className={inputClass}
            type="email"
            value={draft.admin_notification_email}
            onChange={(event) => {
              setDraft({ ...draft, admin_notification_email: event.target.value });
            }}
          />
        </label>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={draft.prices_include_vat}
          onChange={(event) => {
            setDraft({ ...draft, prices_include_vat: event.target.checked });
          }}
        />
        {t("Selling prices include VAT")}
      </label>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={draft.delivery_prices_include_vat}
          onChange={(event) => {
            setDraft({ ...draft, delivery_prices_include_vat: event.target.checked });
          }}
        />
        {t("Configured delivery fees include VAT")}
      </label>
      <p className="mt-3 text-xs text-slate-500">
        {t(
          "Profit, markup and margin use amounts excluding recoverable VAT. Existing orders preserve their original VAT snapshot.",
        )}
      </p>
      {save.isError ? (
        <p className="mt-2 text-sm text-red-700">{errorMessage(save.error)}</p>
      ) : null}
      {save.isSuccess ? <p className="mt-2 text-sm text-emerald-700">{t("Saved.")}</p> : null}
      <button
        type="button"
        className={`${buttonClass} mt-4`}
        disabled={save.isPending}
        onClick={() => {
          save.mutate();
        }}
      >
        {t("Save VAT settings")}
      </button>
    </Panel>
  );
}

function RuleEditor({
  rule,
  categories,
  close,
  onSaved,
}: Readonly<{
  rule: DeliveryRule | null;
  categories: ReadonlyArray<{ id: string; names: unknown; parent_id: string | null }>;
  close: () => void;
  onSaved: () => Promise<void>;
}>): React.ReactNode {
  const { t, locale, errorMessage } = useAdminI18n();
  const [draft, setDraft] = useState<RuleDraft>(() =>
    rule === null
      ? emptyDeliveryRule()
      : {
          name: rule.name,
          active: rule.active,
          customer_type: rule.customer_type,
          city: rule.city,
          region: rule.region,
          category_id: rule.category_id,
          include_subcategories: rule.include_subcategories,
          min_weight_kg: rule.min_weight_kg,
          max_weight_kg: rule.max_weight_kg,
          max_length_cm: rule.max_length_cm,
          max_width_cm: rule.max_width_cm,
          max_height_cm: rule.max_height_cm,
          min_order_value: rule.min_order_value,
          max_order_value: rule.max_order_value,
          free_above: rule.free_above,
          fee: rule.fee,
          priority: rule.priority,
        },
  );
  const save = useMutation({
    mutationFn: async () => {
      const { error } =
        rule === null
          ? await supabase.from("delivery_rules").insert(draft)
          : await supabase.rpc("save_delivery_rule", {
              _rule_id: rule.id,
              _expected_updated_at: rule.updated_at,
              _rule: draft,
            });
      if (error !== null) {
        throw new Error(error.message);
      }
      await onSaved();
      close();
    },
  });
  const set = (patch: Partial<RuleDraft>): void => {
    setDraft({ ...draft, ...patch });
  };
  const numberField = (
    label: Parameters<ReturnType<typeof useAdminI18n>["t"]>[0],
    key:
      | "min_weight_kg"
      | "max_weight_kg"
      | "max_length_cm"
      | "max_width_cm"
      | "max_height_cm"
      | "min_order_value"
      | "max_order_value"
      | "free_above"
      | "fee",
  ): React.ReactNode => (
    <label className="grid gap-1 text-xs">
      {t(label)}
      <input
        className={inputClass}
        type="number"
        min="0"
        step="0.01"
        value={draft[key] ?? ""}
        onChange={(event) => {
          set({ [key]: event.target.value === "" ? null : Number(event.target.value) });
        }}
      />
    </label>
  );
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t("Edit delivery rule")}
    >
      <Panel className="max-h-[92vh] w-full max-w-4xl overflow-y-auto">
        <div className="mb-4 flex justify-between">
          <h2 className="text-lg font-semibold">{t("Edit delivery rule")}</h2>
          <button type="button" className={ghostButtonClass} onClick={close}>
            {t("Cancel")}
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-xs">
            {t("Rule name")}
            <input
              className={inputClass}
              required
              value={draft.name}
              onChange={(event) => {
                set({ name: event.target.value });
              }}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("Customer type")}
            <select
              className={inputClass}
              value={draft.customer_type}
              onChange={(event) => {
                set({
                  customer_type:
                    event.target.value === "company"
                      ? "company"
                      : event.target.value === "individual"
                        ? "individual"
                        : "all",
                });
              }}
            >
              <option value="all">{t("All customers")}</option>
              <option value="individual">{t("Individual")}</option>
              <option value="company">{t("Company")}</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs">
            {t("Priority")}
            <input
              className={inputClass}
              type="number"
              value={draft.priority}
              onChange={(event) => {
                set({ priority: Number(event.target.value) });
              }}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("City (blank for all)")}
            <input
              className={inputClass}
              value={draft.city}
              onChange={(event) => {
                set({ city: event.target.value });
              }}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("Region (blank for all)")}
            <input
              className={inputClass}
              value={draft.region}
              onChange={(event) => {
                set({ region: event.target.value });
              }}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("Category (blank for all)")}
            <select
              className={inputClass}
              value={draft.category_id ?? ""}
              onChange={(event) => {
                set({ category_id: event.target.value === "" ? null : event.target.value });
              }}
            >
              <option value="">{t("All categories")}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.parent_id === null ? "" : "— "}
                  {namesSchema.parse(category.names)[locale]}
                </option>
              ))}
            </select>
          </label>
          {numberField("Minimum weight (kg)", "min_weight_kg")}
          {numberField("Maximum weight (kg)", "max_weight_kg")}
          {numberField("Maximum length (cm)", "max_length_cm")}
          {numberField("Maximum width (cm)", "max_width_cm")}
          {numberField("Maximum height (cm)", "max_height_cm")}
          {numberField("Minimum order value", "min_order_value")}
          {numberField("Maximum order value", "max_order_value")}
          {numberField("Free delivery above", "free_above")}
          {numberField("Delivery fee", "fee")}
        </div>
        <div className="mt-3 flex flex-wrap gap-5">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={draft.include_subcategories}
              onChange={(event) => {
                set({ include_subcategories: event.target.checked });
              }}
            />
            {t("Includes subcategories")}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(event) => {
                set({ active: event.target.checked });
              }}
            />
            {t("Active")}
          </label>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {t(
            "If a weight or dimension condition is set, products missing that measurement do not match this rule.",
          )}
        </p>
        {save.isError ? (
          <p className="mt-3 text-sm text-red-700">{errorMessage(save.error)}</p>
        ) : null}
        <button
          type="button"
          className={`${buttonClass} mt-4`}
          disabled={save.isPending || draft.name.trim().length < 2}
          onClick={() => {
            save.mutate();
          }}
        >
          {t("Save delivery rule")}
        </button>
      </Panel>
    </div>
  );
}
