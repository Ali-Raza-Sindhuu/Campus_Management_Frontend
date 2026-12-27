import { useEffect } from 'react';

/**
 * Names the portal on <html data-portal>, which re-points the identity colours in tokens.css (docs/10 §12.6):
 * graphite for admin, crimson for students, navy for teachers. Menus and dialogs live in <body>, so it sits on the root.
 */
export function usePortalIdentity(portal) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.portal = portal;
    return () => { if (root.dataset.portal === portal) delete root.dataset.portal; };
  }, [portal]);
}
