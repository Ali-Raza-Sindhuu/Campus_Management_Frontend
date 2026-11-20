import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, HelpCircle, ShieldAlert } from 'lucide-react';
import { tuitionFeeData } from '@/data/universityData';
import { PageHero } from '@/components/shared/PageHero';
import { paths } from '@/routes/paths';

export function TuitionFeesPage() {
  const [period, setPeriod] = useState<'semester' | 'year'>('semester');
  const displayTotal = (value: string) => {
    if (period === 'semester') return value;
    return value.replace(/\d[\d,]*/g, (amount) => (Number(amount.replace(/,/g, '')) * 2).toLocaleString());
  };
  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="Tuition and Fees Structure"
        subtitle="Transparent academic fee schedules, admission processing charges, and flexible payment arrangements for undergraduate and graduate programs."
      />

      <div className="public-container mt-12 space-y-10 pb-16">
        {/* Fee Tables */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-line p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-ink">Academic Year 2026–2027 Schedule</h2>
              <p className="text-xs text-slate-500 mt-1">All dues are in PKR (Pakistani Rupees). See the student portal for available payment options.</p>
            </div>
            <div role="group" aria-label="Fee period" className="inline-flex rounded-full border border-line bg-portal-paper p-1">
              {(['semester', 'year'] as const).map((value) => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)} className={`min-h-10 rounded-full px-4 text-xs font-semibold capitalize ${period === value ? 'bg-primary text-white shadow-xs' : 'text-ink-muted hover:text-primary'}`}>{value === 'year' ? 'Per year' : 'Per semester'}</button>)}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="py-4 px-6">Programme Level</th>
                  <th className="py-4 px-4">Admission Fee</th>
                  <th className="py-4 px-4">Tuition / Credit</th>
                  <th className="py-4 px-4">Library / Exam / Lab</th>
                  <th className="py-4 px-4">Security (Refundable)</th>
                  <th className="py-4 px-6 text-right">Avg. total / {period}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {tuitionFeeData.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 font-semibold text-slate-900">{item.programLevel}</td>
                    <td className="py-4 px-4">{item.admissionFee}</td>
                    <td className="py-4 px-4">{item.tuitionFeePerCredit}</td>
                    <td className="py-4 px-4 text-xs">
                      {item.libraryFee} + {item.examinationFee}
                    </td>
                    <td className="py-4 px-4">{item.securityDeposit}</td>
                    <td className="py-4 px-6 text-right font-bold text-primary">{displayTotal(item.sampleTotalPerSemester)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment Policy & Information Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-4">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 mb-2">Online Payment</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Admission fees are paid through the student application checkout. Demo card transactions are simulations and do not transfer funds.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-4">
              <HelpCircle className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 mb-2">Installment Plans</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Students facing unforeseen financial emergencies may apply through the Student Affairs Directorate for semester fee split into 2 or 3 installments.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-4">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 mb-2">Scholarships & Concessions</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Scholarship eligibility and award conditions are governed by the university’s published scholarship criteria.
            </p>
            <Link to={paths.scholarships} className="mt-3 inline-block text-xs font-semibold text-primary hover:underline">
              View Scholarships →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
