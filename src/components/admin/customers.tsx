import { useState } from "react";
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
import { adminCustomerListSchema } from "@/lib/commerce";
import type { AdminCustomer } from "@/lib/commerce";

export function CustomersPage({ company }: Readonly<{ company: boolean }>): React.ReactNode {
  const { t, num, money, date, errorMessage } = useAdminI18n();
  const [q, setQ] = useState("");
  const [accountStatus, setAccountStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminCustomer | null>(null);
  const customers = useQuery({
    queryKey: ["admin", "customers", company, q, accountStatus, page],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_customers", {
        _type: company ? "company" : "individual",
        _q: q.trim(),
        _status: accountStatus,
        _page: page,
      });
      if (error !== null) {
        throw new Error(error.message);
      }
      return adminCustomerListSchema.parse(data);
    },
  });
  return (
    <>
      <PageHeader
        title={t(company ? "Companies" : "Customers")}
        description={t(
          company
            ? "Approve corporate pricing and manage company details and commercial conditions."
            : "Manage individual customers, account status, contacts and order history.",
        )}
      />
      <Panel className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs">
            {t("Search")}
            <input
              className={inputClass}
              value={q}
              onChange={(event) => {
                setQ(event.target.value);
                setPage(1);
              }}
              placeholder={t("Name, email, phone or identification number")}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("Account status")}
            <select
              className={inputClass}
              value={accountStatus}
              onChange={(event) => {
                setAccountStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">{t("All")}</option>
              <option value="active">{t("Active")}</option>
              <option value="suspended">{t("Suspended")}</option>
              {company ? (
                <option value="pending_corporate">{t("Pending corporate approval")}</option>
              ) : null}
            </select>
          </label>
        </div>
      </Panel>
      {customers.isError ? (
        <Panel>
          <p className="text-red-700">{errorMessage(customers.error)}</p>
        </Panel>
      ) : null}
      <Panel className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-xs">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="py-2">{t("Customer")}</th>
              {company ? <th>{t("Company")}</th> : null}
              <th>{t("Contact")}</th>
              <th>{t("Account status")}</th>
              <th>{t("Orders")}</th>
              <th>{t("Total order value")}</th>
              <th>{t("Outstanding orders")}</th>
              <th>{t("Registered")}</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.data?.items.map((customer) => (
              <tr key={customer.id}>
                <td className="py-3 font-medium">
                  {customer.first_name} {customer.last_name}
                </td>
                {company ? (
                  <td>
                    {customer.company_name}
                    <span className="block text-slate-500">{customer.company_id}</span>
                  </td>
                ) : null}
                <td>
                  {customer.email ?? "—"}
                  <span className="block text-slate-500">{customer.phone}</span>
                </td>
                <td>
                  {t(customer.account_status === "active" ? "Active" : "Suspended")}
                  {company && customer.corporate_approved ? (
                    <span className="block text-emerald-700">{t("Corporate approved")}</span>
                  ) : null}
                </td>
                <td>{num(customer.order_count)}</td>
                <td>{money(customer.total_order_value)}</td>
                <td>{num(customer.outstanding_orders)}</td>
                <td>{date(customer.created_at)}</td>
                <td>
                  <button
                    type="button"
                    className="text-sky-700 underline"
                    onClick={() => {
                      setSelected(customer);
                    }}
                  >
                    {t("Edit")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {customers.data?.items.length === 0 ? (
          <p className="py-5 text-sm text-slate-500">{t("No customers match these filters.")}</p>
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
        <span>{t("Page {page}", { page: num(page) })}</span>
        <button
          type="button"
          className={ghostButtonClass}
          disabled={(customers.data?.items.length ?? 0) < 50}
          onClick={() => {
            setPage(page + 1);
          }}
        >
          {t("Next")}
        </button>
      </div>
      {selected === null ? null : (
        <CustomerEditor
          key={`${selected.id}-${selected.updated_at}`}
          customer={selected}
          close={() => {
            setSelected(null);
          }}
        />
      )}
    </>
  );
}

function CustomerEditor({
  customer,
  close,
}: Readonly<{ customer: AdminCustomer; close: () => void }>): React.ReactNode {
  const { t, errorMessage } = useAdminI18n();
  const client = useQueryClient();
  const [draft, setDraft] = useState(customer);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("admin_update_customer", {
        _customer: customer.id,
        _expected_updated_at: customer.updated_at,
        _data: {
          first_name: draft.first_name,
          last_name: draft.last_name,
          phone: draft.phone,
          company_name: draft.company_name,
          company_id: draft.company_id,
          address: draft.address,
          corporate_approved: draft.corporate_approved,
          account_status: draft.account_status,
          commercial_conditions: draft.commercial_conditions,
          internal_notes: draft.internal_notes,
        },
      });
      if (error !== null) {
        throw new Error(error.message);
      }
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin"] });
      close();
    },
  });
  const set = (patch: Partial<AdminCustomer>): void => {
    setDraft({ ...draft, ...patch });
  };
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t("Edit customer")}
    >
      <Panel className="max-h-[90vh] w-full max-w-2xl overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("Edit customer")}</h2>
          <button type="button" className={ghostButtonClass} onClick={close}>
            {t("Cancel")}
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs">
            {t("First name")}
            <input
              className={inputClass}
              value={draft.first_name}
              onChange={(event) => {
                set({ first_name: event.target.value });
              }}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("Last name")}
            <input
              className={inputClass}
              value={draft.last_name}
              onChange={(event) => {
                set({ last_name: event.target.value });
              }}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("Phone")}
            <input
              className={inputClass}
              value={draft.phone}
              onChange={(event) => {
                set({ phone: event.target.value });
              }}
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t("Account status")}
            <select
              className={inputClass}
              value={draft.account_status}
              onChange={(event) => {
                set({ account_status: event.target.value === "active" ? "active" : "suspended" });
              }}
            >
              <option value="active">{t("Active")}</option>
              <option value="suspended">{t("Suspended")}</option>
            </select>
          </label>
          {draft.account_type === "company" ? (
            <>
              <label className="grid gap-1 text-xs">
                {t("Legal company name")}
                <input
                  className={inputClass}
                  value={draft.company_name}
                  onChange={(event) => {
                    set({ company_name: event.target.value });
                  }}
                />
              </label>
              <label className="grid gap-1 text-xs">
                {t("Identification number")}
                <input
                  className={inputClass}
                  value={draft.company_id}
                  onChange={(event) => {
                    set({ company_id: event.target.value });
                  }}
                />
              </label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={draft.corporate_approved}
                  onChange={(event) => {
                    set({ corporate_approved: event.target.checked });
                  }}
                />
                {t("Approve corporate pricing")}
              </label>
              <label className="grid gap-1 text-xs sm:col-span-2">
                {t("Commercial conditions")}
                <textarea
                  className={`${inputClass} h-20 py-2`}
                  value={draft.commercial_conditions}
                  onChange={(event) => {
                    set({ commercial_conditions: event.target.value });
                  }}
                />
              </label>
            </>
          ) : null}
          <label className="grid gap-1 text-xs sm:col-span-2">
            {t("Address")}
            <textarea
              className={`${inputClass} h-20 py-2`}
              value={draft.address}
              onChange={(event) => {
                set({ address: event.target.value });
              }}
            />
          </label>
          <label className="grid gap-1 text-xs sm:col-span-2">
            {t("Internal notes")}
            <textarea
              className={`${inputClass} h-20 py-2`}
              value={draft.internal_notes}
              onChange={(event) => {
                set({ internal_notes: event.target.value });
              }}
            />
          </label>
        </div>
        {save.isError ? (
          <p className="mt-3 text-sm text-red-700">{errorMessage(save.error)}</p>
        ) : null}
        <button
          type="button"
          className={`${buttonClass} mt-4`}
          disabled={save.isPending}
          onClick={() => {
            save.mutate();
          }}
        >
          {t("Save customer")}
        </button>
      </Panel>
    </div>
  );
}
