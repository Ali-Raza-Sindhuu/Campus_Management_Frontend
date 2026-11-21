import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { emptyModuleWorkspaceState, hydrateModuleWorkspace, store, type RootState } from './store';
import {
  getModuleWorkspace,
  saveModuleWorkspace,
  type ModuleWorkspaceKey,
  type ModuleWorkspaceState,
} from '@/services/adminModuleWorkspaceService';

const academicKeys = [
  'erp', 'org', 'batches', 'degrees', 'programMaster', 'sections', 'institution',
  'academicSessions', 'grading', 'timetable',
] as const;
const sisKeys = [
  'sis', 'sisRecords', 'sisEnrollment', 'sisAcademicRecords', 'sisProgression',
  'sisAttendance', 'sisOperations',
] as const;

function snapshotFor(key: ModuleWorkspaceKey, state: RootState): ModuleWorkspaceState {
  const keys = key === 'academic' ? academicKeys : sisKeys;
  return Object.fromEntries(keys.map((name) => [name, state[name]])) as ModuleWorkspaceState;
}

function equal(left: ModuleWorkspaceState, right: ModuleWorkspaceState): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function ModuleWorkspaceSync({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  const load = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      const [academic, sis] = await Promise.all([
        getModuleWorkspace('academic'),
        getModuleWorkspace('sis'),
      ]);
      const workspaceState: ModuleWorkspaceState = {
        ...emptyModuleWorkspaceState(),
        ...academic.data,
        ...sis.data,
      };
      store.dispatch(hydrateModuleWorkspace(workspaceState));
      let revisions: Record<ModuleWorkspaceKey, number> = {
        academic: academic.revision,
        sis: sis.revision,
      };
      let lastSaved: Record<ModuleWorkspaceKey, ModuleWorkspaceState> = {
        academic: snapshotFor('academic', store.getState()),
        sis: snapshotFor('sis', store.getState()),
      };
      let timer: number | undefined;
      let writeQueue = Promise.resolve();
      const unsubscribe = store.subscribe(() => {
        if (timer !== undefined) window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          writeQueue = writeQueue.then(async () => {
            const current = store.getState();
            for (const key of ['academic', 'sis'] as const) {
              const next = snapshotFor(key, current);
              if (equal(next, lastSaved[key])) continue;
              const saved = await saveModuleWorkspace(key, revisions[key], next);
              revisions = { ...revisions, [key]: saved.revision };
              lastSaved = { ...lastSaved, [key]: next };
            }
            setError('');
          }).catch((saveError: unknown) => {
            const message = saveError instanceof Error ? saveError.message : 'Unable to save module data.';
            setError(message);
          });
        }, 500);
      });
      setStatus('ready');
      return () => {
        if (timer !== undefined) window.clearTimeout(timer);
        unsubscribe();
      };
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load module data.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    void load().then((cleanup) => {
      if (cancelled) cleanup?.();
      else dispose = cleanup;
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [load, retry]);

  if (status === 'loading') {
    return <div role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Connecting to academic and SIS services…</div>;
  }
  if (status === 'error') {
    return <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
      <p className="font-semibold">Unable to load academic and SIS data</p>
      <p className="mt-1">{error}</p>
      <button className="mt-3 rounded-lg bg-rose-700 px-3 py-2 font-semibold text-white" onClick={() => setRetry((value) => value + 1)}>Retry</button>
    </div>;
  }
  return <>
    {error && <div role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">Changes could not be saved: {error}</div>}
    {children}
  </>;
}
