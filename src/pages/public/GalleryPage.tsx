import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { useLodge } from '../../context/LodgeContext';
import { LodgeImage } from '../../components/LodgeImage';

export function GalleryPage() {
  const { images, navigate } = useLodge();
  const [branchFilter, setBranchFilter] = useState<'all' | 'dhankawadi' | 'nahre'>('all');
  const [catFilter, setCatFilter] = useState<'all' | 'room' | 'pg' | 'exterior' | 'interior' | 'hero'>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const filtered = images.filter((img) => {
    const branchOk = branchFilter === 'all' || img.branchId === branchFilter || img.branchId === 'all';
    const catOk = catFilter === 'all' || img.category === catFilter;
    return branchOk && catOk;
  });

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, filtered.length]);

  const activePhoto = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
            Visual Tour
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">
            Blossom Inn Lodge Gallery
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
            Tap any photo to inspect rooms, interiors, and branch exteriors in full view.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('booking')}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold self-start md:self-auto whitespace-nowrap"
        >
          Book a Room
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-stone-100 dark:bg-[#191714] p-1 rounded-lg overflow-x-auto no-scrollbar">
          {(['all', 'dhankawadi', 'nahre'] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setBranchFilter(b);
                setLightboxIdx(null);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                branchFilter === b
                  ? 'bg-white dark:bg-[#2A2622] text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {b === 'all' ? 'All Branches' : b === 'dhankawadi' ? 'Dhankawadi' : 'Nahre'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-stone-100 dark:bg-[#191714] p-1 rounded-lg overflow-x-auto no-scrollbar">
          {(['all', 'hero', 'room', 'pg', 'interior', 'exterior'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCatFilter(c);
                setLightboxIdx(null);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap shrink-0 ${
                catFilter === c
                  ? 'bg-white dark:bg-[#2A2622] text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {c === 'pg' ? 'PG' : c}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-12 text-center text-sm text-stone-500">
          No gallery photos match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filtered.map((img, idx) => (
            <figure
              key={img.id}
              className="group rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714]"
            >
              <button
                type="button"
                onClick={() => setLightboxIdx(idx)}
                aria-label={`View ${img.title} full size`}
                className="relative block w-full aspect-[4/3] overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-[#B88E41]"
              >
                <LodgeImage
                  src={img.url}
                  alt={img.title}
                  className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute bottom-2.5 right-2.5 p-2 rounded-lg bg-black/55 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <Expand className="w-3.5 h-3.5" />
                </span>
              </button>
              <figcaption className="p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                  <span>
                    {img.branchId === 'all'
                      ? 'All Branches'
                      : img.branchId === 'dhankawadi'
                      ? 'Dhankawadi'
                      : 'Nahre'}
                  </span>
                  <span className="capitalize">{img.category === 'pg' ? 'PG' : img.category}</span>
                </div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">{img.title}</h3>
                {img.description && (
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    {img.description}
                  </p>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {activePhoto && lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full space-y-3"
          >
            <div className="flex items-center justify-between text-white">
              <div>
                <p className="text-sm font-semibold">{activePhoto.title}</p>
                <p className="text-xs text-stone-300 font-mono-num">
                  {lightboxIdx + 1} / {filtered.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Close photo viewer"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden bg-[#141210] aspect-[4/3] sm:aspect-[16/10]">
              <LodgeImage
                src={activePhoto.url}
                alt={activePhoto.title}
                className="w-full h-full object-contain bg-black"
              />
              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/60 hover:bg-black/80 text-white"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setLightboxIdx((lightboxIdx + 1) % filtered.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/60 hover:bg-black/80 text-white"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {activePhoto.description && (
              <p className="text-xs sm:text-sm text-stone-200 text-center">
                {activePhoto.description}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
