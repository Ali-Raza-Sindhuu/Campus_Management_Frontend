import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import { getApiErrorMessage } from '@/services/apiErrors';

type Scheme = { id: number; code: string; name: string; isDefault?: boolean; is_default?: boolean };
type Envelope<T> = { success: boolean; message: string; data: T };
const inputClass = 'h-10 rounded-lg border px-3 text-sm';

export function GradingSchemeDefaults() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const client = useQueryClient();
  const schemes = useQuery({
    queryKey: ['managed-grading-schemes'],
    queryFn: async () => {
      const response = await apiDataClient.get<Envelope<Scheme[] | { rows: Scheme[] }>>(apiEndpoints.academic.assessment.gradingSchemes);
      const data = response.data.data;
      return Array.isArray(data) ? data : data.rows;
    },
  });
  const mutate = useMutation({
    mutationFn: async (action: 'default' | 'clone') => {
      if (selectedId == null) throw new Error('Select a grading scheme first.');
      if (action === 'default') {
        return apiDataClient.post<Envelope<unknown>>(apiEndpoints.academic.assessment.setDefaultGradingScheme(selectedId), {});
      }
      if (!code.trim() || !name.trim()) throw new Error('Enter a clone code and name.');
      return apiDataClient.post<Envelope<unknown>>(apiEndpoints.academic.assessment.cloneGradingScheme(selectedId), {
        code: code.trim(), name: name.trim(), ...(effectiveFrom ? { effectiveFrom } : {}),
      });
    },
    onSuccess: async (_result, action) => {
      setError('');
      setNotice(action === 'default' ? 'Default grading scheme updated.' : 'Grading scheme cloned.');
      await client.invalidateQueries({ queryKey: ['managed-grading-schemes'] });
    },
    onError: (reason) => { setNotice(''); setError(getApiErrorMessage(reason, 'Grading scheme action failed.')); },
  });
  return <section className="space-y-3 rounded-xl border bg-white p-4">
    <h3 className="font-semibold">Default grading scheme &amp; clone</h3>
    {schemes.isError && <p role="alert" className="text-sm text-rose-700">{getApiErrorMessage(schemes.error, 'Grading schemes could not be loaded.')}</p>}
    <div className="flex flex-wrap gap-2"><select aria-label="Managed grading scheme" className={inputClass} value={selectedId ?? ''} onChange={(event) => setSelectedId(event.target.value ? Number(event.target.value) : null)}><option value="">Select scheme</option>{schemes.data?.map((scheme) => <option key={scheme.id} value={scheme.id}>{scheme.code} · {scheme.name}{scheme.isDefault || scheme.is_default ? ' (Default)' : ''}</option>)}</select><button className={`${inputClass} bg-slate-900 text-white disabled:opacity-40`} disabled={selectedId == null || mutate.isPending} onClick={() => mutate.mutate('default')}>Set default</button></div>
    <div className="flex flex-wrap gap-2"><input aria-label="Clone grading scheme code" className={inputClass} placeholder="New code" value={code} onChange={(event) => setCode(event.target.value)} /><input aria-label="Clone grading scheme name" className={inputClass} placeholder="New name" value={name} onChange={(event) => setName(event.target.value)} /><input aria-label="Clone effective date" className={inputClass} type="date" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} /><button className={`${inputClass} bg-slate-900 text-white disabled:opacity-40`} disabled={selectedId == null || mutate.isPending} onClick={() => mutate.mutate('clone')}>Clone to new version</button></div>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
  </section>;
}
