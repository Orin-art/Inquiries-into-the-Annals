import { useEffect, useState } from 'react';

interface EraImageProps {
  src?: string;
  alt: string;
  yearLabel: string;
  eraName: string;
  caption?: string;
  className?: string;
}

export function EraImage({
  src,
  alt,
  yearLabel,
  eraName,
  caption,
  className = '',
}: EraImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const showFallback = !src || hasError;

  return (
    <figure className={`flex flex-col ${className}`}>
      <div className="relative w-full aspect-16/9 overflow-hidden bg-[#EBE6DF] border border-[#E4DDD2]">
        {!showFallback ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F3EFE8] via-[#EBE5DA] to-[#DFD7C8] text-[#1C1917]">
            <svg
              width="36"
              height="36"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
              className="mb-4 text-[#78350F]/70"
            >
              <circle cx="18" cy="18" r="16" stroke="currentColor" strokeWidth="1" />
              <circle cx="18" cy="18" r="10" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
              <line x1="18" y1="2" x2="18" y2="34" stroke="currentColor" strokeWidth="1" />
              <line x1="2" y1="18" x2="34" y2="18" stroke="currentColor" strokeWidth="1" />
            </svg>
            <div className="font-mono text-xs tracking-widest text-[#57534E] tabular-nums">
              {yearLabel}
            </div>
            <div className="font-serif text-2xl font-semibold mt-1 tracking-tight text-[#1C1917]">
              {eraName}
            </div>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-xs font-serif italic text-[#6B655D]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
