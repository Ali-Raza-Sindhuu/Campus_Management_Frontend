import { useEffect, useState } from 'react';
import { getAcademicLookup } from '@/services/academicModuleService';

const lookupCache = new Map<string, Promise<Map<number, string>>>();

function getLookupMap(resource: string): Promise<Map<number, string>> {
  const cached = lookupCache.get(resource);
  if (cached) return cached;
  const request = getAcademicLookup(resource)
    .then((options) => new Map(options.map((option) => [option.id, option.label])))
    .catch((cause: unknown) => {
      lookupCache.delete(resource);
      throw cause;
    });
  lookupCache.set(resource, request);
  return request;
}

export function LookupValue({ resource, id }: { resource: string; id: number | string | null }) {
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLabel('');
    setError('');
    if (id === null || id === '') return () => { active = false; };
    void getLookupMap(resource).then((labels) => {
      if (active) setLabel(labels.get(Number(id)) ?? '');
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Unable to load lookup label.');
    });
    return () => { active = false; };
  }, [attempt, id, resource]);

  if (error) {
    return (
      <button type="button" className="text-danger underline" title={error} onClick={() => setAttempt((current) => current + 1)}>
        Lookup unavailable ({id})
      </button>
    );
  }
  return <span>{label || (id === null || id === '' ? '—' : `#${id}`)}</span>;
}
