import {
  AdmissionSteps,
  FeaturedProgrammes,
  FacultiesGrid,
  FinalCta,
  Hero,
  NewsAndEvents,
  ScholarshipsBand,
  WhyChooseUs,
} from '@/components/home/HomeSections';

export function HomePage() {
  return (
    <>
      <Hero />
      <WhyChooseUs />
      <FeaturedProgrammes />
      <AdmissionSteps />
      <FacultiesGrid />
      <NewsAndEvents />
      <ScholarshipsBand />
      <FinalCta />
    </>
  );
}
