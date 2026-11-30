import { useLodge } from '../context/LodgeContext';
import { BlossomLogoMark } from './Navbar';

export function Footer() {
  const { navigate, settings } = useLodge();

  return (
    <footer className="no-print border-t border-stone-200 dark:border-stone-800 bg-[#F3EFE8] dark:bg-[#161412] text-stone-700 dark:text-stone-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <BlossomLogoMark />
            <span className="font-display text-xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
              {settings.siteName}
            </span>
          </div>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            {settings.tagline}. Two welcoming Pune locations in Dhankawadi and Nahre with flexible 3-hour, full-day, and PG stays.
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Explore
          </h3>
          <div className="flex flex-col items-start gap-2 text-sm">
            <button type="button" onClick={() => navigate('home')} className="hover:text-[#B88E41]">
              Home
            </button>
            <button type="button" onClick={() => navigate('dhankawadi')} className="hover:text-[#B88E41]">
              Dhankawadi Branch
            </button>
            <button type="button" onClick={() => navigate('nahre')} className="hover:text-[#B88E41]">
              Nahre Branch &amp; PG
            </button>
            <button type="button" onClick={() => navigate('gallery')} className="hover:text-[#B88E41]">
              Gallery
            </button>
            <button type="button" onClick={() => navigate('about')} className="hover:text-[#B88E41]">
              About Us
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Dhankawadi Branch
          </h3>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            {settings.dhankawadiAddress}
          </p>
          <a
            href={`tel:${(settings.dhankawadiPhone || '+918669948999').replace(/\s+/g, '')}`}
            className="inline-block font-mono-num text-sm font-medium text-[#161412] dark:text-[#F4EFE6] hover:text-[#B88E41] py-1"
          >
            {settings.dhankawadiPhone}
          </a>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Nahre Branch
          </h3>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            {settings.nahreAddress}
          </p>
          <a
            href={`tel:${(settings.nahrePhone || '+918669948994').replace(/\s+/g, '')}`}
            className="inline-block font-mono-num text-sm font-medium text-[#161412] dark:text-[#F4EFE6] hover:text-[#B88E41] py-1"
          >
            {settings.nahrePhone}
          </a>
        </div>
      </div>
      <div className="border-t border-stone-200/80 dark:border-stone-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500 dark:text-stone-400">
          <span>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => navigate('booking')} className="hover:text-[#B88E41]">
              Online Booking
            </button>
            <button type="button" onClick={() => navigate('contact')} className="hover:text-[#B88E41]">
              Customer Support
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
