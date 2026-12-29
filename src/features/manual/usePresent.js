import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/** Full screen for showing the manual to other people. It stays on while the reader moves from chapter to chapter. */
export function usePresent() {
  const [on, setOn] = useState(() => typeof document !== 'undefined' && Boolean(document.fullscreenElement));
  useEffect(() => {
    const look = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', look);
    return () => document.removeEventListener('fullscreenchange', look);
  }, []);
  const toggle = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);
  return [on, toggle];
}

/** True only while the browser prints, so the long printed version is not kept in the page all the time. */
export function usePrinting() {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const start = () => flushSync(() => setPrinting(true)); const end = () => setPrinting(false);
    window.addEventListener('beforeprint', start); window.addEventListener('afterprint', end);
    return () => { window.removeEventListener('beforeprint', start); window.removeEventListener('afterprint', end); };
  }, []);
  return printing;
}
