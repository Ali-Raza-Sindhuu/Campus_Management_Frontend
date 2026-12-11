import { Suspense, useEffect, useMemo, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/apps/campus-erp/components/ui/tabs';
import { hasAdminPermission } from '@/admin/access/adminAccess';
import { EmptyState } from '@/components/ui/empty-state';
import { LockKeyhole } from 'lucide-react';

export interface AdmissionTabProps {
  cycleId: string;
}

export interface TabDefinition {
  id: string;
  label: string;
  permission: string;
  permissionPath?: string;
  count?: number;
  action?: ReactNode;
  component: LazyExoticComponent<ComponentType<AdmissionTabProps>> | ComponentType<AdmissionTabProps>;
}

export function useResolvedTab(tabs: readonly TabDefinition[]) {
  const [searchParams, setSearchParams] = useSearchParams();

  const allowedTabs = useMemo(
    () => tabs.filter((tab) => hasAdminPermission(tab.permission, tab.permissionPath)),
    [tabs],
  );

  const rawTab = searchParams.get('tab');
  const activeTab = useMemo(
    () => allowedTabs.find((tab) => tab.id === rawTab) ?? allowedTabs[0] ?? null,
    [allowedTabs, rawTab],
  );

  useEffect(() => {
    if (!activeTab) return;
    if (rawTab !== activeTab.id) {
      const next = new URLSearchParams(searchParams);
      next.set('tab', activeTab.id);
      setSearchParams(next, { replace: true });
    }
  }, [activeTab, rawTab, searchParams, setSearchParams]);

  const setActiveTab = (tabId: string) => {
    if (!allowedTabs.some((tab) => tab.id === tabId)) return;
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next);
  };

  return { allowedTabs, activeTab, setActiveTab };
}

export function TabbedPage({
  tabs,
  allowedTabs,
  activeTab,
  onTabChange,
  cycleId,
}: {
  tabs: readonly TabDefinition[];
  allowedTabs: readonly TabDefinition[];
  activeTab: TabDefinition | null;
  onTabChange: (tabId: string) => void;
  cycleId: string;
}) {
  if (!allowedTabs.length || !activeTab) {
    return (
      <EmptyState
        icon={LockKeyhole}
        title="No permitted tabs"
        description="Your assigned group permissions do not allow viewing any tab in this section."
        className="py-12"
      />
    );
  }

  return (
    <Tabs value={activeTab.id} onValueChange={onTabChange} className="w-full">
      <TabsList
        variant="line"
        className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-line bg-transparent p-0"
      >
        {allowedTabs.map((tab) => (
          <TabsTrigger
            key={tab.id}
            value={tab.id}
            className="flex-none rounded-none border-b-2 border-transparent px-3.5 py-2.5 text-sm font-medium text-ink-muted hover:text-ink data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary after:hidden"
          >
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-primary-soft px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-primary">
                {tab.count}
              </span>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>

      {tabs.map((tab) => {
        if (tab.id !== activeTab.id) return null;
        const ActiveComponent = tab.component;
        return (
          <TabsContent key={tab.id} value={tab.id} className="mt-4">
            <Suspense fallback={<p role="status" className="academic-muted py-8 text-sm">Loading tab…</p>}>
              <ActiveComponent cycleId={cycleId} />
            </Suspense>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
