import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAdminI18n } from "@/components/admin/admin-i18n";
import type { AdminKey } from "@/lib/admin-i18n";
import { PageHeader, Panel } from "@/components/admin/admin-shell";
import { SalesDashboard } from "@/components/admin/sales-dashboard";

const statsSchema = z.object({
  total_products: z.number(),
  published_products: z.number(),
  draft_products: z.number(),
  review_rows: z.number(),
  active_suppliers: z.number(),
  missing_images: z.number(),
  missing_translations: z.number(),
  price_changes_30d: z.number(),
  recent_imports: z.array(
    z.object({
      id: z.string(),
      filename: z.string(),
      status: z.string(),
      created_at: z.string(),
      supplier: z.string(),
      total_rows: z.number(),
    }),
  ),
});

export const Route = createFileRoute("/admin/")({ component: Dashboard });

function Dashboard(): React.ReactNode {
  const { t, num, date, status, errorMessage } = useAdminI18n();
  const stats = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_dashboard_stats");
      if (error !== null) {
        throw new Error(error.message);
      }
      return statsSchema.parse(data);
    },
  });
  const cards: ReadonlyArray<
    readonly [AdminKey, Exclude<keyof z.infer<typeof statsSchema>, "recent_imports">]
  > = [
    ["Master products", "total_products"],
    ["Published on store", "published_products"],
    ["Draft products", "draft_products"],
    ["Import rows awaiting review", "review_rows"],
    ["Active suppliers", "active_suppliers"],
    ["Missing images", "missing_images"],
    ["Missing approved translations", "missing_translations"],
    ["Supplier price changes (30 days)", "price_changes_30d"],
  ];
  return (
    <>
      <PageHeader
        title={t("Dashboard")}
        description={t("Live figures from the CET catalog and supplier records.")}
      />
      {stats.isError ? (
        <Panel>
          <p className="text-sm text-red-700">{errorMessage(stats.error)}</p>
        </Panel>
      ) : null}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(([label, key]) => {
          const value = stats.data?.[key];
          return (
            <Panel key={key}>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {t(label)}
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums">
                {value === undefined ? "—" : num(value)}
              </p>
            </Panel>
          );
        })}
      </div>
      <Panel className="mt-6">
        <h2 className="mb-3 font-semibold">{t("Recent imports")}</h2>
        {stats.data?.recent_imports.length === 0 ? (
          <p className="text-sm text-slate-500">
            {t("No supplier files imported yet.")}{" "}
            <Link to="/admin/imports" className="font-semibold underline">
              {t("Start an import")}
            </Link>
          </p>
        ) : null}
        <ul className="divide-y divide-slate-100">
          {stats.data?.recent_imports.map((job) => (
            <li key={job.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2 text-sm">
              <Link
                to="/admin/imports/$jobId"
                params={{ jobId: job.id }}
                className="min-w-0 truncate font-medium hover:underline"
              >
                {job.supplier} — {job.filename}
              </Link>
              <span className="text-slate-500">
                {t("{n} rows", { n: num(job.total_rows) })} · {status(job.status)} ·{" "}
                {date(job.created_at)}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
      <SalesDashboard />
    </>
  );
}
