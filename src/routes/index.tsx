import { createFileRoute } from "@tanstack/react-router";
import { catalogQuery } from "@/lib/catalog.functions";
import { HomePage } from "@/components/store/home-page";
import { StoreShell } from "@/components/store/store-shell";
import { discoverySchema } from "@/lib/store";
export const Route = createFileRoute("/")({
  validateSearch: discoverySchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  head: () => ({ meta: [
    { title: "CET — ტექნოლოგია უკეთესი ყოველდღიურობისთვის" },
    { name: "description", content: "ელექტრონიკა და საყოფაცხოვრებო ტექნიკა პირადი და საქმიანი საჭიროებებისთვის. აღმოაჩინეთ CET-ის კოლექცია." },
    { property: "og:title", content: "CET — ტექნოლოგია უკეთესი ყოველდღიურობისთვის" },
    { property: "og:description", content: "აღმოაჩინეთ CET-ის ელექტრონიკისა და საყოფაცხოვრებო ტექნიკის კოლექცია." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});
function Index() {
  return <StoreShell locale="ka"><HomePage locale="ka" /></StoreShell>;
}
