import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/apps/campus-erp/components/ui/tabs";
import { useFinanceReadOnly } from "@/apps/campus-erp/store";
import FeeTab from "./FeeTab";
import SlabTab from "./SlabTab";
import DuesTab from "./DuesTab";

export default function Step2() {
  const ro = useFinanceReadOnly();
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Finance, fee structures & scholarship slabs</h1>
      {ro && <p className="mb-3 text-sm text-amber-700">Only Super Admin and Finance Officer can edit fees. You are viewing read-only.</p>}
      <Tabs defaultValue="fees" className="mt-3 space-y-4">
        <TabsList><TabsTrigger value="fees">Fee structures</TabsTrigger><TabsTrigger value="slabs">Scholarship slabs</TabsTrigger><TabsTrigger value="dues">Student dues</TabsTrigger></TabsList>
        <TabsContent value="fees"><FeeTab /></TabsContent><TabsContent value="slabs"><SlabTab /></TabsContent><TabsContent value="dues"><DuesTab /></TabsContent>
      </Tabs>
    </>
  );
}
