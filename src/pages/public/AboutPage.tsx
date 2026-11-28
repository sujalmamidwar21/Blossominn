import { useLodge } from '../../context/LodgeContext';
import { LodgeImage } from '../../components/LodgeImage';
import { REAL_LODGE_PHOTOS } from '../../data/seedCatalog';

export function AboutPage() {
  const { settings, navigate } = useLodge();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
          Our Hospitality Philosophy
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
          About {settings.siteName}
        </h1>
        <p className="text-base text-stone-600 dark:text-stone-300 leading-relaxed max-w-3xl">
          {settings.aboutStory}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800">
          <LodgeImage src={REAL_LODGE_PHOTOS.nahreReception} alt="Blossom Inn Reception Desk" className="w-full h-full" />
        </div>
        <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800">
          <LodgeImage src={REAL_LODGE_PHOTOS.banner} alt="Blossom Inn Pune Branches Banner" className="w-full h-full" />
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-2xl font-semibold">Cancellation &amp; Check-In Policy</h2>
        <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
          {settings.cancellationPolicy}
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('booking')}
            className="px-5 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold"
          >
            Reserve Your Stay
          </button>
        </div>
      </div>
    </div>
  );
}
