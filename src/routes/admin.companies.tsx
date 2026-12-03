import { createFileRoute } from "@tanstack/react-router";
import { CustomersPage } from "@/components/admin/customers";
export const Route = createFileRoute("/admin/companies")({
  head: () => ({
    meta: [
      { title: "CET — Corporate customer management" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Companies,
});
function Companies(): React.ReactNode {
  return <CustomersPage company />;
}
