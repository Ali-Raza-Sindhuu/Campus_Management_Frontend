import { ModuleNotConnectedPage } from "@/components/ModuleNotConnectedPage";

export function AdminReportsPage() {
  return <ModuleNotConnectedPage
    title="Reports"
    description="Reports are not connected to a backend reporting module yet. No sample or synthetic report rows are shown."
    plannedContent={["Searchable, server-paginated reports", "Role-authorized exports", "Operational and academic reporting"]}
  />;
}
