import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/apps/campus-erp/components/ui/tabs";
import { useAppSelector } from "@/apps/campus-erp/store";
import SchemeTab from "./SchemeTab";
import CalendarTab from "./CalendarTab";

export default function Step1() {
  const role = useAppSelector((s) => s.erp.role);
  return (
    <>
      {role !== "Super Admin" && <p className="mb-3 text-sm text-amber-700">Viewing as {role}: configuration is read-only.</p>}
      <Tabs defaultValue="scheme" className="space-y-4">
        <TabsList>
          
          <TabsTrigger value="scheme">Study scheme</TabsTrigger><TabsTrigger value="calendar">Calendar & rules</TabsTrigger>
        </TabsList>
        
        <TabsContent value="scheme"><SchemeTab /></TabsContent><TabsContent value="calendar"><CalendarTab /></TabsContent>
      </Tabs>
    </>
  );
}
