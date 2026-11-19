import { Link, Outlet } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

/** Standalone admissions workspace; it must not inherit the academic portal sidebar. */
export function AdmissionLayout() {
  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-tight">NorthBridge University</span>
              <span className="block text-[10px] uppercase tracking-widest text-slate-500">Online Admissions</span>
            </span>
          </Link>
          <span className="text-xs font-semibold text-slate-500">Admissions Workspace</span>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
