import { useQuery } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { ApiError, apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import { getApiErrorMessage } from '@/services/apiErrors';
import type { InternationalDetails } from '@/services/internationalAdmissionsService';
import type { ApiResponse } from '@/types/api';

type AdminInternationalDetails = InternationalDetails & { id: number };

export function AdminInternationalDetailsPanel({ applicationId }: { applicationId: number }) {
  const details = useQuery({
    queryKey: ['admin-international-details', applicationId],
    queryFn: async () => {
      try {
        const response = await apiDataClient.get<ApiResponse<AdminInternationalDetails>>(
          endpoints.admin.applicationInternational(applicationId),
        );
        return response.data.data;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
  });
  if (details.isPending) return <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">Loading international details…</p>;
  if (details.isError) return <div role="alert" className="mt-4 flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertCircle className="size-4 shrink-0" />{getApiErrorMessage(details.error, 'International details are unavailable.')}</div>;
  if (!details.data) return <p className="mt-4 rounded-lg border border-dashed border-slate-300 p-4 text-xs text-slate-600">International details have not been submitted yet.</p>;
  const item = details.data;
  return <section className="mt-4 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
    <h4 className="text-sm font-bold text-slate-900">International applicant details</h4>
    <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
      <Field label="Nationality" value={item.nationalityCountry} />
      <Field label="Passport number" value={item.passportNumber} />
      <Field label="Passport issuing country" value={item.passportIssuingCountry} />
      <Field label="Country of residence" value={item.countryOfResidence} />
      <Field label="Passport validity" value={`${item.passportIssueDate} – ${item.passportExpiryDate}`} />
      <Field label="Visa status" value={item.visaStatus} />
      <Field label="Visa type / number" value={[item.visaType, item.visaNumber].filter(Boolean).join(' / ')} />
      <Field label="Qualification equivalence" value={`${item.equivalenceBody}: ${item.equivalenceStatus}`} />
      <Field label="Equivalence certificate" value={item.equivalenceCertificateNumber} />
      <Field label="Funding source" value={item.fundingSource} />
      <Field label="Sponsor" value={item.sponsorName} />
    </div>
  </section>;
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return <div className="rounded-lg bg-white/80 p-2.5"><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 text-slate-800">{value || 'Not provided'}</p></div>;
}
