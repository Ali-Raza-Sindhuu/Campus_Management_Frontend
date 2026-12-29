import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Download, Layers3, Printer, X } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { buildManualPdf } from '@/features/manual/manualPdf';

function CoverIllustration() {
  return <div className="manual-details-cover" aria-hidden="true"><div className="manual-details-cover-brand"><BookOpen className="size-4" />NORTHBRIDGE UNIVERSITY</div><div className="manual-details-cover-lines"><span /><span /><span /></div><div className="manual-details-cover-title">System<br />Features<br />Details</div><div className="manual-details-cover-grid"><i /><i /><i /><i /><i /><i /></div><small>ILLUSTRATED USER MANUAL</small></div>;
}

export default function ManualDetailsPage() {
  const { go } = useManualUrl();
  const [pdfUrl, setPdfUrl] = useState(''); const currentUrl = useRef('');
  useEffect(() => () => { if (currentUrl.current) URL.revokeObjectURL(currentUrl.current); }, []);
  return <ManualShell slug="system-features-details" tools={() => <Button variant="primary" onClick={() => window.print()}><Printer aria-hidden="true" />Print guide</Button>}>
    {(data) => {
      const overview = data.overview ?? {};
      const openPdf = (download = false) => { if (currentUrl.current) URL.revokeObjectURL(currentUrl.current); const url = URL.createObjectURL(buildManualPdf(data)); currentUrl.current = url; setPdfUrl(url); if (download) { const link = document.createElement('a'); link.href = url; link.download = 'campus-management-system-features.pdf'; link.click(); } };
      return <div className="manual-details-page">
        <section className="manual-reference-card manual-details-hero">
          <CoverIllustration />
          <div className="manual-details-copy"><p className="manual-overline">CAMPUS MANAGEMENT / USER GUIDE</p><h2>Explore the campus management system</h2><p>{overview.description}</p><div className="manual-details-meta"><div><span>Edition</span><b>{overview.edition ?? data.revision}</b></div><div><span>Modules</span><b>{overview.modules ?? data.modules?.length ?? 0}</b></div><div><span>Features</span><b>{overview.features ?? 0}</b></div><div><span>Screenshots</span><b>{overview.screenshots ?? 0}</b></div></div><Button variant="secondary" onClick={() => openPdf()}><BookOpen aria-hidden="true" />Preview PDF</Button></div>
        </section>
        <section className="manual-details-section"><div><h2>Contents</h2><p>Browse the main workspaces and open a module to read its detailed workflows.</p></div><div className="manual-details-modules">{(data.modules ?? []).map((module) => <button type="button" key={module} onClick={() => go({ module })}><span className="manual-details-module-icon"><Layers3 className="size-5" /></span><span><b>{module}</b><small>Open module guide</small></span><ArrowRight className="ml-auto size-4" /></button>)}</div></section>
        <section className="manual-details-actions"><div><h2>Illustrated guide</h2><p>Use the manual to understand each workspace, follow common tasks, and connect related records across the system.</p></div><div><Button variant="secondary" onClick={() => openPdf(true)}><Download aria-hidden="true" />Download PDF</Button><Button onClick={() => go({ module: data.modules?.[0] })}>Start exploring <ArrowRight aria-hidden="true" /></Button></div></section>
        {pdfUrl && <section className="manual-pdf-preview" aria-label="PDF preview"><div className="manual-pdf-preview-head"><div><strong>Campus Management System Features</strong><span>Preview of the downloadable PDF</span></div><button type="button" onClick={() => setPdfUrl('')} aria-label="Close PDF preview"><X className="size-4" /></button></div><iframe title="Campus Management System features PDF" src={pdfUrl} /></section>}
      </div>;
    }}
  </ManualShell>;
}
