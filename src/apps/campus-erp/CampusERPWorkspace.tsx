import { useLayoutEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Provider } from 'react-redux';
import { CampusERPPage } from './App';
import { store } from './store';
import { setRole, type Role } from './store/erpSlice';
import { getActiveAdminRole } from '@/admin/access/adminAccess';
import { ModuleWorkspaceSync } from './ModuleWorkspaceSync';

function mapAdminRoleToCampusRole(): Role {
  const role = getActiveAdminRole();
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

  useLayoutEffect(() => {
    store.dispatch(setRole(mapAdminRoleToCampusRole()));
  }, []);

  return (
    <div className="campus-erp-app min-h-full">
      <Provider store={store}>
        <ModuleWorkspaceSync workspace="academic">
          <CampusERPPage pageKey={page ?? 'dash'} />
        </ModuleWorkspaceSync>
      </Provider>
    </div>
  );
}
