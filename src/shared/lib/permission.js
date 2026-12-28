import { createContext, useContext } from 'react';

/**
 * Who may press what (docs/10 §5.1). The admin shell provides `(code) => boolean`; buttons and row menus with a `can`
 * code hide themselves when it says no. Outside the shell (website, student and teacher portals) everything is allowed.
 */
export const PermissionContext = createContext(() => true);
export const usePermission = () => useContext(PermissionContext);
