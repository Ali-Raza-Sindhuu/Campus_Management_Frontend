import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/apps/campus-erp/components/ui/tabs";
import FacultiesTab from "./FacultiesTab";
import DepartmentsTab from "./DepartmentsTab";

export default function OrgPage() {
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
