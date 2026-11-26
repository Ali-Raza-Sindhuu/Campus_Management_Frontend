import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Barcode,
  BookOpen,
  CalendarCheck,
  Coins,
  DollarSign,
  FolderTree,
  LayoutDashboard,
  Library,
  ListTree,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { LibraryDashboardTab } from './LibraryDashboardTab';
import { LibraryCatalogueTab } from './LibraryCatalogueTab';
import { LibraryCategoriesTab } from './LibraryCategoriesTab';
import { LibraryCirculationTab } from './LibraryCirculationTab';
import { LibraryMembersTab } from './LibraryMembersTab';
import { LibraryReservationsTab } from './LibraryReservationsTab';
import { LibraryFinesTab } from './LibraryFinesTab';
import { LibrarySettingsTab } from './LibrarySettingsTab';
import { LibraryReportsTab } from './LibraryReportsTab';
import { LibraryJobsTab } from './LibraryJobsTab';

interface AdminLibraryWorkspaceProps {
  module?: string;
}

export function AdminLibraryWorkspace({ module }: AdminLibraryWorkspaceProps) {
  const navigate = useNavigate();
  const routeParams = useParams<{ module?: string }>();
  const activeModule = module || routeParams.module || 'dashboard';

  const normalizedTab = useMemo(() => {
    switch (activeModule) {
      case 'catalogue':
      case 'catalog':
      case 'inventory':
        return 'catalogue';
      case 'categories':
        return 'categories';
      case 'circulation':
        return 'circulation';
      case 'members':
        return 'members';
      case 'reservations':
      case 'holds':
        return 'reservations';
      case 'fines':
        return 'fines';
      case 'settings':
      case 'policies':
        return 'settings';
      case 'reports':
        return 'reports';
      case 'jobs':
        return 'jobs';
      case 'dashboard':
      default:
        return 'dashboard';
    }
  }, [activeModule]);

  function handleTabChange(tab: string) {
    if (tab === 'dashboard') {
      navigate('/admin/library');
    } else {
      navigate(`/admin/library/${tab}`);
    }
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'catalogue', label: 'Catalogue & Copies', icon: BookOpen },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'circulation', label: 'Circulation Desk', icon: Barcode },
    { id: 'members', label: 'Members & Clearance', icon: Users },
    { id: 'reservations', label: 'Holds & Reservations', icon: CalendarCheck },
    { id: 'fines', label: 'Fines', icon: DollarSign },
    { id: 'settings', label: 'Policy Settings', icon: Settings },
    { id: 'reports', label: 'Reports & Export', icon: ListTree },
    { id: 'jobs', label: 'Jobs Panel', icon: Coins },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Top Banner / Heading */}
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-2.5 text-white shadow-xs">
            <Library className="size-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Library Management System</h1>
            <p className="text-xs text-slate-500">Live circulation, cataloguing, patron standing, automated jobs, and reporting.</p>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 pb-px scrollbar-thin">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = normalizedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-all ${
                isActive
                  ? 'border-blue-600 text-blue-600 font-bold'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
              }`}
            >
              <Icon className={`size-4 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div>
        {normalizedTab === 'dashboard' && <LibraryDashboardTab onNavigate={handleTabChange} />}
        {normalizedTab === 'catalogue' && <LibraryCatalogueTab />}
        {normalizedTab === 'categories' && <LibraryCategoriesTab />}
        {normalizedTab === 'circulation' && <LibraryCirculationTab />}
        {normalizedTab === 'members' && <LibraryMembersTab />}
        {normalizedTab === 'reservations' && <LibraryReservationsTab />}
        {normalizedTab === 'fines' && <LibraryFinesTab />}
        {normalizedTab === 'settings' && <LibrarySettingsTab />}
        {normalizedTab === 'reports' && <LibraryReportsTab />}
        {normalizedTab === 'jobs' && <LibraryJobsTab />}
      </div>
    </div>
  );
}
