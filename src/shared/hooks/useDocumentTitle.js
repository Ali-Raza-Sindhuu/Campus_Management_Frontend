import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Northbridge University` : 'Northbridge University';
  }, [title]);
}
