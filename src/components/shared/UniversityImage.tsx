import { useEffect, useState } from 'react';
import campusHero from '@/assets/campus-hero.png';

interface UniversityImageProps {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  loading?: 'eager' | 'lazy';
  fill?: boolean;
}

export function UniversityImage({
  src,
  alt,
  className = '',
  imageClassName = '',
  loading = 'lazy',
  fill = false,
}: UniversityImageProps) {
  const [failed, setFailed] = useState(false);
  const [imageSource, setImageSource] = useState(src);

  useEffect(() => {
    setFailed(false);
    setImageSource(src);
  }, [src]);

  return (
    <div className={`${fill ? 'absolute inset-0' : 'relative'} overflow-hidden bg-gradient-to-br from-primary-soft via-white to-neutral-soft ${className}`}>
      {!failed && (
        <img
          src={imageSource}
          alt={imageSource === campusHero ? 'NorthBridge University campus' : alt}
          loading={loading}
          decoding="async"
          onError={() => {
            if (imageSource !== campusHero) setImageSource(campusHero);
            else setFailed(true);
          }}
          className={`absolute inset-0 h-full w-full object-cover ${imageClassName}`}
        />
      )}
    </div>
  );
}
