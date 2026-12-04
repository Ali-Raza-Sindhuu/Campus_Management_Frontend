import type { RouteObject } from 'react-router-dom';
import { PublicLayout } from '@/layouts/PublicLayout';
import { HomePage } from '@/pages/public/HomePage';
import { AboutPage } from '@/pages/public/AboutPage';
import { LeadershipPage } from '@/pages/public/LeadershipPage';
import { FacultiesPage } from '@/pages/public/FacultiesPage';
import { DepartmentsPage } from '@/pages/public/DepartmentsPage';
import { DegreeProgrammesPage } from '@/pages/public/DegreeProgrammesPage';
import { ProgramsPage } from '@/pages/public/ProgramsPage';
import { ProgrammeDetailPage } from '@/pages/public/ProgrammeDetailPage';
import { ShortCoursesPage } from '@/pages/public/ShortCoursesPage';
import { ShortCourseDetailPage } from '@/pages/public/ShortCourseDetailPage';
import { AdmissionsPage } from '@/pages/public/AdmissionsPage';
import { InternationalStudentsPage } from '@/pages/public/InternationalStudentsPage';
import { ScholarshipsPage } from '@/pages/public/ScholarshipsPage';
import { TuitionFeesPage } from '@/pages/public/TuitionFeesPage';
import { AcademicCalendarPage } from '@/pages/public/AcademicCalendarPage';
import { ResearchPage } from '@/pages/public/ResearchPage';
import { CampusLifePage } from '@/pages/public/CampusLifePage';
import { CampusFacilitiesPage } from '@/pages/public/CampusFacilitiesPage';
import { NewsAnnouncementsPage } from '@/pages/public/NewsAnnouncementsPage';
import { EventsPage } from '@/pages/public/EventsPage';
import { CareersPage } from '@/pages/public/CareersPage';
import { CareerOfferDecisionPage } from '@/pages/public/CareerOfferDecisionPage';
import { JobDetailsPage } from '@/pages/public/JobDetailsPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { FaqPage } from '@/pages/public/FaqPage';
import { LibraryCataloguePage } from '@/pages/public/LibraryCataloguePage';
import { NotFoundPage } from '@/pages/public/NotFoundPage';

/**
 * Public marketing and institutional website covering all 20 required university sections.
 * Also owns the global catch-all 404 (`*`), so it is listed last in AppRoutes.
 */
export const publicRoutes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'about/leadership', element: <LeadershipPage /> },
      { path: 'academics/faculties', element: <FacultiesPage /> },
      { path: 'academics/departments', element: <DepartmentsPage /> },
      { path: 'academics/degree-programmes', element: <DegreeProgrammesPage /> },
      { path: 'academics/programs', element: <ProgramsPage /> },
      { path: 'programs', element: <ProgramsPage /> },
      { path: 'programs/:id', element: <ProgrammeDetailPage /> },
      { path: 'short-courses', element: <ShortCoursesPage /> },
      { path: 'short-courses/:slug', element: <ShortCourseDetailPage /> },
      { path: 'admissions', element: <AdmissionsPage /> },
      { path: 'admissions/international', element: <InternationalStudentsPage /> },
      { path: 'international-students', element: <InternationalStudentsPage /> },
      { path: 'scholarships', element: <ScholarshipsPage /> },
      { path: 'admissions/tuition-fees', element: <TuitionFeesPage /> },
      { path: 'academics/calendar', element: <AcademicCalendarPage /> },
      { path: 'research', element: <ResearchPage /> },
      { path: 'campus-life', element: <CampusLifePage /> },
      { path: 'campus-life/facilities', element: <CampusFacilitiesPage /> },
      { path: 'library', element: <LibraryCataloguePage /> },
      { path: 'news-announcements', element: <NewsAnnouncementsPage /> },
      { path: 'events', element: <EventsPage /> },
      { path: 'careers', element: <CareersPage /> },
      { path: 'careers/offers/:token', element: <CareerOfferDecisionPage /> },
      { path: 'careers/:id', element: <JobDetailsPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'faqs', element: <FaqPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
