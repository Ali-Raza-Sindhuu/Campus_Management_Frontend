import { ModuleNotConnectedPage } from "@/components/ModuleNotConnectedPage";

export function FinanceDashboardPage() {
  return <ModuleNotConnectedPage
    title="Finance"
    description="Finance records are not yet connected to a finance backend module."
    plannedContent={["Student fees and payment verification", "Vouchers, expenses and approvals", "Chart of accounts, ledgers and reconciliation", "Finance reports and audit trail"]}
  />;
}
