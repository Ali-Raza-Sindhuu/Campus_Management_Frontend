import { lazyPage } from '@/app/lazyPage';
import { ApplicantShell } from './applicant/ApplicantShell';
import { PublicShell } from './components/PublicShell';

const page = lazyPage;
const BusRoutes = page(() => import('./components/CampusServices').then((file) => ({ default: file.BusRoutes })));
const HostelCharges = page(() => import('./components/CampusServices').then((file) => ({ default: file.HostelCharges })));
const HomePage = page(() => import('./pages/HomePage'));
const AboutPage = page(() => import('./pages/AboutPage'));
const LeadershipPage = page(() => import('./pages/LeadershipPage'));
const FacultiesPage = page(() => import('./pages/FacultiesPage'));
const FacultyDetailPage = page(() => import('./pages/FacultyDetailPage'));
const DepartmentsPage = page(() => import('./pages/DepartmentsPage'));
const DepartmentDetailPage = page(() => import('./pages/DepartmentDetailPage'));
const ProgramsPage = page(() => import('./pages/ProgramsPage'));
const ProgramDetailPage = page(() => import('./pages/ProgramDetailPage'));
const AcademicCalendarPage = page(() => import('./pages/AcademicCalendarPage'));
const AdmissionsPage = page(() => import('./pages/AdmissionsPage'));
const EligibilityPage = page(() => import('./pages/EligibilityPage'));
const FeeStructurePage = page(() => import('./pages/FeeStructurePage'));
const ScholarshipsPage = page(() => import('./pages/ScholarshipsPage'));
const InquiryPage = page(() => import('./pages/InquiryPage'));
const CampusFacilitiesPage = page(() => import('./pages/CampusFacilitiesPage'));
const CmsPage = page(() => import('./pages/CmsPage'));
const NewsPage = page(() => import('./pages/NewsPage'));
const EventsPage = page(() => import('./pages/EventsPage'));
const PostDetailPage = page(() => import('./pages/PostDetailPage'));
const CareersPage = page(() => import('./pages/CareersPage'));
const VacancyDetailPage = page(() => import('./pages/VacancyDetailPage'));
const LibraryPage = page(() => import('./pages/LibraryPage'));
const ContactPage = page(() => import('./pages/ContactPage'));
const FaqsPage = page(() => import('./pages/FaqsPage'));
const ApplyPage = page(() => import('./pages/ApplyPage'));
const TrackApplicationPage = page(() => import('./pages/TrackApplicationPage'));
const AdmissionResultsPage = page(() => import('./pages/AdmissionResultsPage'));
const applicant = (file, name = 'default') => page(() => import(`./applicant/${file}.jsx`).then((module) => ({ default: module[name] })));
const ApplicantLogin = applicant('ApplicantLoginPage');
const ApplicantHome = applicant('ApplicantHomePage');
const ApplicantApplication = applicant('ApplicantApplicationPage');
const ApplicantCorrect = applicant('ApplicantCorrectPage');
const ApplicantAccount = applicant('ApplicantAccountPages', 'ApplicantAccountPage');
const ApplicantPassword = applicant('ApplicantAccountPages', 'ApplicantPasswordPage');
const CampusMapPage = page(() => import('./pages/CampusMapPage'));
const JobOfferPage = page(() => import('./pages/JobOfferPage'));
const VerifyLetterPage = page(() => import('./pages/VerifyLetterPage'));
const NotFoundPage = page(() => import('./pages/NotFoundPage'));

const campus = [{ label: 'Campus Life', to: '/campus/life' }];
const admissions = [{ label: 'Admissions', to: '/admissions' }];

/** Public website routes — docs/12 (P-01 … P-10). Portals have their own route trees and are never linked from here. */
export const publicRoutes = {
  element: <PublicShell />,
  children: [
    { index: true, element: <HomePage /> },
    { path: 'verify', element: <VerifyLetterPage /> },
    { path: 'about', element: <AboutPage /> },
    { path: 'about/leadership', element: <LeadershipPage /> },
    { path: 'academics', element: <ProgramsPage /> },
    { path: 'academics/programs', element: <ProgramsPage /> },
    { path: 'academics/programs/:code', element: <ProgramDetailPage /> },
    { path: 'academics/faculties', element: <FacultiesPage /> },
    { path: 'academics/faculties/:code', element: <FacultyDetailPage /> },
    { path: 'academics/departments', element: <DepartmentsPage /> },
    { path: 'academics/departments/:code', element: <DepartmentDetailPage /> },
    { path: 'academics/calendar', element: <AcademicCalendarPage /> },
    { path: 'admissions', element: <AdmissionsPage /> },
    { path: 'admissions/eligibility', element: <EligibilityPage /> },
    { path: 'admissions/fee-structure', element: <FeeStructurePage /> },
    { path: 'admissions/scholarships', element: <ScholarshipsPage /> },
    { path: 'admissions/inquiry', element: <InquiryPage /> },
    { path: 'admissions/results', element: <AdmissionResultsPage /> },
    { path: 'admissions/international', element: <CmsPage key="international" slug="international-students" breadcrumbs={admissions} /> },
    { path: 'campus/facilities', element: <CampusFacilitiesPage /> },
    { path: 'campus/map', element: <CampusMapPage /> },
    { path: 'campus/life', element: <CmsPage key="life" slug="campus-life" /> },
    { path: 'campus/hostel', element: <CmsPage key="hostel" slug="hostel" breadcrumbs={campus} live={<HostelCharges />} /> },
    { path: 'campus/transport', element: <CmsPage key="transport" slug="transport" breadcrumbs={campus} live={<BusRoutes />} /> },
    { path: 'research', element: <CmsPage key="research" slug="research" /> },
    { path: 'privacy', element: <CmsPage key="privacy" slug="privacy" /> },
    { path: 'terms', element: <CmsPage key="terms" slug="terms" /> },
    { path: 'image-credits', element: <CmsPage key="image-credits" slug="image-credits" /> },
    { path: 'pages/:slug', element: <CmsPage /> }, // pages added in A-901
    { path: 'news', element: <NewsPage /> },
    { path: 'news/:slug', element: <PostDetailPage /> },
    { path: 'events', element: <EventsPage /> },
    { path: 'events/:slug', element: <PostDetailPage /> },
    { path: 'careers', element: <CareersPage /> },
    { path: 'careers/offers/:token', element: <JobOfferPage /> },
    { path: 'careers/:slug', element: <VacancyDetailPage /> },
    { path: 'library', element: <LibraryPage /> },
    { path: 'contact', element: <ContactPage /> },
    { path: 'faqs', element: <FaqsPage /> },
    { path: 'apply', element: <ApplyPage /> },
    { path: 'apply/track', element: <TrackApplicationPage /> },
    { path: 'apply/login', element: <ApplicantLogin /> },
    { element: <ApplicantShell />, children: [
      { path: 'apply/home', element: <ApplicantHome /> },
      { path: 'apply/account', element: <ApplicantAccount /> },
      { path: 'apply/password', element: <ApplicantPassword /> },
      { path: 'apply/applications/:id', element: <ApplicantApplication /> },
      { path: 'apply/applications/:id/edit', element: <ApplicantCorrect /> },
    ] },
    { path: '*', element: <NotFoundPage /> },
  ],
};
