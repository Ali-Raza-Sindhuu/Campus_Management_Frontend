import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap, KeyRound, Library } from 'lucide-react';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';
import { MemberLibrarySelfService } from '@/components/library/MemberLibrarySelfService';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const isLibraryPath = location.pathname.includes('/library');
  const [activeTab, setActiveTab] = useState<'lms' | 'library' | 'security'>(
    isLibraryPath ? 'library' : 'lms',
  );

  useEffect(() => {
    if (location.pathname.includes('/library')) {
      setActiveTab('library');
    }
  }, [location.pathname]);

  function handleTabChange(tab: 'lms' | 'library' | 'security') {
    setActiveTab(tab);
    if (tab === 'library') {
      navigate('/teacher/library');
    } else if (tab === 'security') {
      navigate('/teacher/settings');
    } else {
      navigate('/teacher/dashboard');
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Navigation Switcher */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => handleTabChange('lms')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === 'lms'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <GraduationCap className="size-4" />
          Teacher Portal
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('library')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === 'library'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Library className="size-4" />
          Library Self-Service
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('security')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === 'security'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <KeyRound className="size-4" />
          Account & Password
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'library' ? (
        <MemberLibrarySelfService portalType="staff" />
      ) : activeTab === 'lms' ? (
        <div className="space-y-6">
          <ModuleNotConnectedPage
            title="Teacher learning portal"
            description="Teaching and learning records are not connected to the backend yet. No sample courses, assignments, students, or marks are shown."
            plannedContent={[
              'Assigned courses and sections',
              'Course materials and announcements',
              'Assessments, submissions, and results',
            ]}
          />
        </div>
      ) : (
        <section className="mx-auto max-w-4xl">
          <ChangePasswordForm role="teacher" />
        </section>
      )}
    </div>
  );
}
