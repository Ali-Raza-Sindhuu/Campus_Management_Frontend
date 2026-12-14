import { lazy } from 'react';

const retryKey = () => `northbridge:chunk-retry:${window.location.pathname}`;

/** Retry a lazy page once after a deploy leaves the browser holding an old chunk URL. */
export function lazyPage(importer) {
  return lazy(async () => {
    try {
      const module = await importer();
      window.sessionStorage.removeItem(retryKey());
      return module;
    } catch (error) {
      const message = String(error?.message ?? error);
      const isChunkFailure = /dynamically imported module|loading chunk|chunkloaderror|failed to fetch/i.test(message);
      const key = retryKey();
      if (isChunkFailure && !window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, '1');
        window.location.reload();
        return new Promise(() => {});
      }
      window.sessionStorage.removeItem(key);
      throw error;
    }
  });
}
