import { useState } from 'react';
import { Building, MapPin, Clock, CheckCircle, X } from 'lucide-react';
import { campusFacilitiesData } from '@/data/universityData';
import { publicImages } from '@/data/publicImages';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { PageHero } from '@/components/shared/PageHero';
import { Button } from '@/components/ui/button';

export function CampusFacilitiesPage() {
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const photos = [publicImages.library, publicImages.laboratory, publicImages.sports, publicImages.residence];
  return (
    <div className="font-sans bg-portal-paper min-h-screen pb-16">
      <PageHero
        title="Campus Facilities & Infrastructure"
        subtitle="Explore state-of-the-art libraries, high-tech computing labs, residential hostels, athletic grounds, and healthcare facilities."
      />

      <div className="public-container mt-12 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {campusFacilitiesData.map((facility) => (
            <div
              key={facility.id}
              className="public-lift overflow-hidden bg-white rounded-2xl shadow-xs border border-line transition-shadow flex flex-col justify-between"
            >
              <button type="button" className="block w-full text-left" aria-label={`View photo of ${facility.name}`} onClick={() => setLightbox({ src: photos[campusFacilitiesData.indexOf(facility) % photos.length], alt: `${facility.name} campus facility` })}>
                <UniversityImage src={photos[campusFacilitiesData.indexOf(facility) % photos.length]} alt={`${facility.name} campus facility`} className="aspect-[16/8]" />
              </button>
              <div className="p-6 sm:p-8">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-md bg-primary-soft text-primary text-xs font-semibold">
                      {facility.category}
                    </span>
                    <h3 className="text-xl font-bold text-slate-900 mt-2">{facility.name}</h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <Building className="w-5 h-5" />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 mt-3 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>Location: {facility.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Timings: {facility.timings}</span>
                  </div>
                </div>

                <p className="mt-4 text-sm text-slate-600 leading-relaxed">{facility.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Key Amenities</p>
                <div className="flex flex-wrap gap-2">
                  {facility.features.map((feature, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-100 text-slate-700 text-xs font-medium"
                    >
                      <CheckCircle className="w-3 h-3 text-primary" />
                      <span>{feature}</span>
                    </span>
                  ))}
                </div>
              </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {lightbox && (
        <div role="dialog" aria-modal="true" aria-label={lightbox.alt} className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4" onClick={() => setLightbox(null)}>
          <Button type="button" variant="ghost" size="icon" aria-label="Close image" onClick={() => setLightbox(null)} className="absolute right-4 top-4 text-white hover:bg-white/10 hover:text-white"><X className="h-6 w-6" /></Button>
          <UniversityImage src={lightbox.src} alt={lightbox.alt} className="aspect-[16/10] w-full max-w-5xl rounded-2xl" />
        </div>
      )}
    </div>
  );
}
