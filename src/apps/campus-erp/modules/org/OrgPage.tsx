import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/apps/campus-erp/components/ui/tabs";
import { useAppDispatch } from "@/apps/campus-erp/store";
import { getApiErrorMessage } from "@/services/apiErrors";
import { getAcademicOrganization } from "@/services/academicStructureService";
import { replaceAcademicOrganization } from "@/apps/campus-erp/store/orgSlice";
import FacultiesTab from "./FacultiesTab";
import DepartmentsTab from "./DepartmentsTab";

export default function OrgPage() {
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getAcademicOrganization()
      .then((organization) => {
        if (active) dispatch(replaceAcademicOrganization(organization));
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, "Unable to load faculties and departments."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [dispatch, retry]);

  if (loading) return <p role="status" className="rounded-2xl bg-white p-5 text-sm text-slate-600">Loading faculties and departments from the backend…</p>;
  if (error) return <section role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
    <p className="font-semibold">Unable to load academic organization</p>
    <p className="mt-1">{error}</p>
    <button className="mt-3 rounded-lg bg-rose-700 px-3 py-2 font-semibold text-white" onClick={() => setRetry((value) => value + 1)}>Retry</button>
  </section>;

  return (
    <Tabs defaultValue="fac" className="space-y-4">
      <TabsList>
        <TabsTrigger value="fac">Faculties</TabsTrigger>
        <TabsTrigger value="dept">Departments</TabsTrigger>
      </TabsList>
      <TabsContent value="fac"><FacultiesTab /></TabsContent>
      <TabsContent value="dept"><DepartmentsTab /></TabsContent>
    </Tabs>
  );
}
