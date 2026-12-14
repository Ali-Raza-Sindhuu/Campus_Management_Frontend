import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { Button } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** `/apply` until the applicant portal ships (docs/12, phase P2). */
export default function ApplyComingSoonPage() {
  useDocumentTitle('Online application');
  return (
    <div className="grid min-h-[70vh] lg:grid-cols-2">
      <div className="relative hidden lg:block"><img src="/images/students.png" alt="" className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-brand-900/40" /></div>
      <div className="flex flex-col justify-center px-6 py-16 sm:px-16">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><FileText className="size-7" aria-hidden="true" /></span>
        <h1 className="mt-6 text-4xl font-extrabold">Online application</h1>
        <p className="mt-3 text-lg text-ink-600">Create an account and apply to Northbridge online.</p>
        <p className="mt-6 rounded-lg bg-info-50 p-4 text-info-700">Online applications are launching soon. Meanwhile, send us an inquiry and our admissions team will guide you.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="public-cta" size="lg"><Link to="/admissions/inquiry">Ask admissions</Link></Button>
          <Button asChild variant="ghost" size="lg"><Link to="/"><ArrowLeft aria-hidden="true" />Home</Link></Button>
        </div>
      </div>
    </div>
  );
}
