import { useParams } from "react-router-dom";
import { ModuleNotConnectedPage } from "@/components/ModuleNotConnectedPage";
import { AdminLibraryWorkspace } from "./library/AdminLibraryWorkspace";

type WorkspaceKey = "administration" | "library" | "hostel" | "transport";

const workspaceInfo: Record<WorkspaceKey, { title: string; description: string; plannedContent: string[] }> = {
  administration: {
    title: "Campus Administration",
    description: "Administrative operations are not connected to a backend module yet.",
    plannedContent: ["Campus services and facilities", "Building and room operations", "Assets, maintenance and utilities"],
  },
  library: {
    title: "Library",
    description: "Library operations are not connected to a backend module yet.",
    plannedContent: ["Catalog and circulation", "Borrowers, loans and returns", "Library inventory and reports"],
  },
  hostel: {
    title: "Hostel",
    description: "Hostel operations are not connected to a backend module yet.",
    plannedContent: ["Hostels, rooms and allocations", "Resident services and complaints", "Hostel charges and occupancy"],
  },
  transport: {
    title: "Transport",
    description: "Transport operations are not connected to a backend module yet.",
    plannedContent: ["Fleet and vehicle maintenance", "Routes and schedules", "Student transport assignments"],
  },
};

export function OperationalWorkspacePage({ workspace }: { workspace: WorkspaceKey }) {
  const { module } = useParams();
  if (workspace === "library") {
    return <AdminLibraryWorkspace module={module} />;
  }
  const info = workspaceInfo[workspace];
  return <ModuleNotConnectedPage
    {...info}
    title={module ? `${info.title} · ${module.replaceAll("-", " ")}` : info.title}
  />;
}
