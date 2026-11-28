import { useState } from 'react';
import { useLodge } from '../../context/LodgeContext';
import { LodgeImage } from '../../components/LodgeImage';

export function GalleryPage() {
  const { images, navigate } = useLodge();
  const [branchFilter, setBranchFilter] = useState<'all' | 'dhankawadi' | 'nahre'>('all');
  const [catFilter, setCatFilter] = useState<'all' | 'room' | 'pg' | 'exterior' | 'interior' | 'hero'>('all');

  const filtered = images.filter((img) => {
    const branchOk = branchFilter === 'all' || img.branchId === branchFilter || img.branchId === 'all';
    const catOk = catFilter === 'all' || img.category === catFilter;
    return branchOk && catOk;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
            Visual Tour
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">
            Blossom Inn Lodge Gallery
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('booking')}
          className="px-5 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold self-start md:self-auto"
        >
          Book a Room
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 bg-stone-100 dark:bg-[#191714] p-1 rounded-lg">
          {(['all', 'dhankawadi', 'nahre'] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBranchFilter(b)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                branchFilter === b
                  ? 'bg-white dark:bg-[#2A2622] text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {b === 'all' ? 'All Branches' : b}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-stone-100 dark:bg-[#191714] p-1 rounded-lg">
          {(['all', 'hero', 'room', 'pg', 'interior', 'exterior'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                catFilter === c
                  ? 'bg-white dark:bg-[#2A2622] text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-12 text-center text-sm text-stone-500">
          No gallery photos match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((img) => (
            <figure
              key={img.id}
              className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714]"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <LodgeImage src={img.url} alt={img.title} className="w-full h-full hover:scale-105 transition-transform duration-500" />
              </div>
              <figcaption className="p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                  <span className="capitalize">{img.branchId === 'all' ? 'All Branches' : img.branchId}</span>
                  <span className="capitalize">{img.category}</span>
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
    </div>
  );
}
