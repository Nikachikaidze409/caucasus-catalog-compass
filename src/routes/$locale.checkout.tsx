import { createFileRoute } from "@tanstack/react-router";
import { CheckoutPage } from "@/components/store/checkout-page";
import { commerceCopy } from "@/lib/commerce-copy";
import { localeSchema } from "@/lib/store";
export const Route = createFileRoute("/$locale/checkout")({
  head: ({ params }) => {
    const locale = localeSchema.parse(params.locale);
    const text = commerceCopy[locale];
    const title = `${text.checkoutTitle} | CET`;
    return {
      meta: [
        { title },
        { name: "description", content: text.noOnlinePayment },
        { property: "og:title", content: title },
        { property: "og:description", content: text.noOnlinePayment },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: Checkout,
});
function Checkout() {
  return <CheckoutPage locale={localeSchema.parse(Route.useParams().locale)} />;
}
