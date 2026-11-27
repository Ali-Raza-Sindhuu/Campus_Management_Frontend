import { useLayoutEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Provider } from 'react-redux';
import { CampusERPPage } from './App';
import { store } from './store';
import { setRole, type Role } from './store/erpSlice';
import { getActiveAdminRole, type AdminRole } from '@/admin/access/adminAccess';

function mapAdminRoleToCampusRole(role: AdminRole): Role {
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') return 'Super Admin';
  if (role === 'ACADEMIC_MANAGER') return 'Academic Manager';
  if (role === 'ACADEMIC_OFFICER') return 'Academic Officer';
  if (role === 'FACULTY_DEAN') return 'Faculty Dean';
  if (role === 'DEPARTMENT_HEAD') return 'Department Head';
  if (role === 'ADMISSIONS_OFFICER') return 'Admission Counselor';
  if (['FINANCE_OFFICER', 'FINANCE_MANAGER', 'TREASURER', 'ACCOUNTS_OFFICER', 'PROCUREMENT_OFFICER'].includes(role)) return 'Finance Officer';
  return 'Faculty';
}

export function CampusERPWorkspace() {
  const { page } = useParams<{ page?: string }>();
  const role = getActiveAdminRole();

  useLayoutEffect(() => {
    if (role) store.dispatch(setRole(mapAdminRoleToCampusRole(role)));
  }, [role]);

  if (!role) return <p role="status" className="p-6 text-sm text-slate-500">Loading administrator session…</p>;

  return (
    <div className="campus-erp-app min-h-full">
      <Provider store={store}>
        <CampusERPPage pageKey={page ?? 'dash'} />
      </Provider>
    </div>
  );
}
