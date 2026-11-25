import { useParams } from "react-router-dom";
import { ModuleNotConnectedPage } from "@/components/ModuleNotConnectedPage";

export function FinanceModulePage() {
  const { module } = useParams();
  return <ModuleNotConnectedPage
    title={`Finance${module ? ` · ${module.replaceAll("-", " ")}` : ""}`}
    description="This finance workspace is not connected to a backend endpoint yet."
    plannedContent={["Finance records from the backend", "Searchable and paginated lists", "Version-aware updates and audit history"]}
  />;
}
