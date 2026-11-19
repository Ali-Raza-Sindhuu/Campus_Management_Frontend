import {
  AdmissionSteps,
  CampusLifeBento,
  FeaturedProgrammes,
  FacultiesGrid,
  FinalCta,
  Hero,
  KeyNumbers,
  NewsAndEvents,
  PartnersMarquee,
  ScholarshipsBand,
  StudentStories,
  WhyChooseUs,
} from '@/components/home/HomeSections';

export function HomePage() {
  return (
    <>
      <Hero />
      <KeyNumbers />
      <WhyChooseUs />
      <FeaturedProgrammes />
      <AdmissionSteps />
      <FacultiesGrid />
      <CampusLifeBento />
      <NewsAndEvents />
      <StudentStories />
      <ScholarshipsBand />
      <PartnersMarquee />
      <FinalCta />
    </>
  );
}
