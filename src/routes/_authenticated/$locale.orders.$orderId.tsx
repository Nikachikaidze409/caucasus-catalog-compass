import { createFileRoute } from "@tanstack/react-router";
import { OrderPage } from "@/components/store/order-page";
import { StoreShell } from "@/components/store/store-shell";
import { catalogQuery } from "@/lib/catalog.functions";
import { commerceCopy } from "@/lib/commerce-copy";
import { localeSchema } from "@/lib/store";
export const Route = createFileRoute("/_authenticated/$locale/orders/$orderId")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  head: ({ params }) => {
    const locale = localeSchema.parse(params.locale);
    const text = commerceCopy[locale];
    const title = `${text.orderDetails} | CET`;
    return {
      meta: [
        { title },
        { name: "description", content: text.orderTimeline },
        { property: "og:title", content: title },
        { property: "og:description", content: text.orderTimeline },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: Order,
});
function Order() {
  const params = Route.useParams();
  const locale = localeSchema.parse(params.locale);
  return (
    <StoreShell locale={locale}>
      <OrderPage locale={locale} orderId={params.orderId} />
    </StoreShell>
  );
}
