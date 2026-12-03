import { createFileRoute } from "@tanstack/react-router";
import { CartPage } from "@/components/store/cart-page";
import { commerceCopy } from "@/lib/commerce-copy";
import { localeSchema } from "@/lib/store";
export const Route = createFileRoute("/$locale/cart")({
  head: ({ params }) => {
    const locale = localeSchema.parse(params.locale);
    const text = commerceCopy[locale];
    const title = `${text.cart} | CET`;
    return {
      meta: [
        { title },
        { name: "description", content: text.orderSummary },
        { property: "og:title", content: title },
        { property: "og:description", content: text.orderSummary },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: Cart,
});
function Cart() {
  return <CartPage locale={localeSchema.parse(Route.useParams().locale)} />;
}
