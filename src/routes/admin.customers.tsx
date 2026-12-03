import { createFileRoute } from "@tanstack/react-router";
import { CustomersPage } from "@/components/admin/customers";
export const Route = createFileRoute("/admin/customers")({
  head: () => ({
    meta: [{ title: "CET — Customer management" }, { name: "robots", content: "noindex" }],
  }),
  component: Customers,
});
function Customers(): React.ReactNode {
  return <CustomersPage company={false} />;
}
