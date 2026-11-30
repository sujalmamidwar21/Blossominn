import { useState } from 'react';
import { ArrowRight, BedDouble, Calendar, Clock, MapPin, Phone, ShieldCheck, Star } from 'lucide-react';
import { useLodge } from '../../context/LodgeContext';
import { LodgeImage } from '../../components/LodgeImage';
import { deriveLiveRoomStatus } from '../../utils/bookingLogic';
import { REAL_LODGE_PHOTOS } from '../../data/seedCatalog';
import { BookingType, BranchId } from '../../types/lodge';

export function HomePage() {
  const { navigate, branches, rooms, pgRooms, pricing, images, locks, feedback, settings } =
    useLodge();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [quickBranch, setQuickBranch] = useState<BranchId>('dhankawadi');
  const [quickStayType, setQuickStayType] = useState<BookingType>('Full-Day');
  const [quickDate, setQuickDate] = useState<string>(todayStr);

  const heroImg =
    images.find((i) => i.isHero)?.url || images[0]?.url || REAL_LODGE_PHOTOS.roomDeskAc;

  const dkRooms = rooms.filter((r) => r.branchId === 'dhankawadi');
  const nhRooms = rooms.filter((r) => r.branchId === 'nahre');
  const dkAvailable = dkRooms.filter((r) => deriveLiveRoomStatus(r, locks) === 'Available').length;
  const nhAvailable = nhRooms.filter((r) => deriveLiveRoomStatus(r, locks) === 'Available').length;

  const dkPricing = pricing.find((p) => p.branchId === 'dhankawadi');
  const nhPricing = pricing.find((p) => p.branchId === 'nahre');

  const dkBranch = branches.find((b) => b.id === 'dhankawadi');
  const nhBranch = branches.find((b) => b.id === 'nahre');

  const handleQuickFind = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedType: BookingType =
      quickBranch !== 'nahre' && quickStayType === 'PG' ? 'Full-Day' : quickStayType;
    navigate('booking', {
      branch: quickBranch,
      bookingType: resolvedType,
      checkInDate: quickDate,
    });
  };

  return (
    <div className="space-y-14 sm:space-y-20 pb-16 sm:pb-20">
      {/* Hero Section */}
      <section className="relative min-h-[440px] sm:min-h-[540px] lg:min-h-[600px] flex items-end overflow-hidden bg-[#141210]">
        <LodgeImage
          src={heroImg}
          alt="Blossom Inn Lodge signature bedroom"
          className="absolute inset-0 w-full h-full opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#11100E] via-[#11100E]/55 to-black/25" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-14 lg:py-20">
          <div className="max-w-2xl space-y-5">
            <p className="text-xs sm:text-sm font-medium tracking-wide text-[#D4AF37]">
              Dhankawadi &amp; Nahre · Pune Hospitality
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.08] text-balance">
              Welcome to Blossom Inn Lodge
            </h1>
            <p className="text-lg sm:text-xl text-stone-200 font-normal">
              {settings.tagline}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate('booking')}
                className="px-6 py-3.5 rounded-lg bg-[#B88E41] hover:bg-[#A07A33] text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                Book Your Room
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#locations"
                className="px-6 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/25 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Explore Our Locations
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Stay Finder Strip (Mobile & Desktop) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 sm:-mt-10 relative z-20">
        <form
          onSubmit={handleQuickFind}
          className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] shadow-lg shadow-black/5 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end"
        >
          <div>
            <label
              htmlFor="quick-branch"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5"
            >
              Select Location
            </label>
            <select
              id="quick-branch"
              value={quickBranch}
              onChange={(e) => {
                const next = e.target.value as BranchId;
                setQuickBranch(next);
                if (next !== 'nahre' && quickStayType === 'PG') {
                  setQuickStayType('Full-Day');
                }
              }}
              className="w-full min-h-[44px] px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-base sm:text-sm text-stone-900 dark:text-stone-100"
            >
              <option value="dhankawadi">Dhankawadi (₹{dkPricing?.fullDayRate ?? 1200})</option>
              <option value="nahre">Nahre &amp; PG (₹{nhPricing?.fullDayRate ?? 800})</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="quick-stay-type"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5"
            >
              Stay Format
            </label>
            <select
              id="quick-stay-type"
              value={quickStayType}
              onChange={(e) => setQuickStayType(e.target.value as BookingType)}
              className="w-full min-h-[44px] px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-base sm:text-sm text-stone-900 dark:text-stone-100"
            >
              <option value="Full-Day">Full-Day (12 PM → 11 AM)</option>
              <option value="3-Hour">3-Hour Express Stay</option>
              {quickBranch === 'nahre' && <option value="PG">Nahre PG Bed</option>}
            </select>
          </div>

          <div>
            <label
              htmlFor="quick-date"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5"
            >
              Check-in Date
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#B88E41] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="quick-date"
                type="date"
                min={todayStr}
                value={quickDate}
                onChange={(e) => setQuickDate(e.target.value)}
                className="w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-base sm:text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 whitespace-nowrap"
          >
            Check Availability
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* Two Lodge Locations Section */}
      <section id="locations" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
              Our Pune Addresses
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
              Two Dedicated Lodge Branches
            </h2>
          </div>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md">
            Live room availability tracked independently across both branches, with 3-hour express and full-day stays.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Dhankawadi Card */}
          <article className="rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] flex flex-col">
            <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100 dark:bg-stone-900">
              <LodgeImage
                src={REAL_LODGE_PHOTOS.dhankawadiExterior}
                alt="Blossom Inn Lodge Dhankawadi exterior"
                className="w-full h-full hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span className="font-medium text-[#9A722C] dark:text-[#D4AF37]">Branch 01</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{dkRooms.length} Total Rooms</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-emerald-700 dark:text-emerald-400 font-medium">
                    {dkAvailable} Available Now
                  </span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
                  Blossom Inn Lodge – Dhankawadi
                </h3>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {dkBranch?.description}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 flex items-start gap-1.5 pt-1">
                  <MapPin className="w-4 h-4 shrink-0 text-[#B88E41] mt-0.5" />
                  <span>{settings.dhankawadiAddress}</span>
                </p>
                <a
                  href={`tel:${(settings.dhankawadiPhone || '+918669948999').replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 text-xs font-mono-num font-medium text-stone-700 dark:text-stone-300 hover:text-[#B88E41]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#B88E41]" />
                  {settings.dhankawadiPhone}
                </a>
              </div>

              <div className="pt-4 border-t border-stone-200/80 dark:border-stone-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Full-Day / 3-Hour Rates</p>
                  <p className="font-mono-num text-lg font-semibold text-[#161412] dark:text-[#F4EFE6]">
                    ₹{(dkPricing?.fullDayRate ?? 1200).toLocaleString('en-IN')}{' '}
                    <span className="text-xs font-normal text-stone-500">
                      · ₹{(dkPricing?.threeHourRate ?? 650).toLocaleString('en-IN')} (3h)
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate('dhankawadi', { branch: 'dhankawadi' })}
                    className="px-4 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                  >
                    View 16 Rooms
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('booking', { branch: 'dhankawadi' })}
                    className="px-4 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    Book Dhankawadi
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* Nahre Card */}
          <article className="rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] flex flex-col">
            <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100 dark:bg-stone-900">
              <LodgeImage
                src={REAL_LODGE_PHOTOS.nahreExterior}
                alt="Blossom Inn Lodge Nahre exterior"
                className="w-full h-full hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span className="font-medium text-[#9A722C] dark:text-[#D4AF37]">Branch 02</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    {nhRooms.length} Lodge Rooms + {pgRooms.length} PG Suites
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-emerald-700 dark:text-emerald-400 font-medium">
                    {nhAvailable} Available Now
                  </span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
                  Blossom Inn Lodge – Nahre
                </h3>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {nhBranch?.description}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 flex items-start gap-1.5 pt-1">
                  <MapPin className="w-4 h-4 shrink-0 text-[#B88E41] mt-0.5" />
                  <span>{settings.nahreAddress}</span>
                </p>
                <a
                  href={`tel:${(settings.nahrePhone || '+918669948998').replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 text-xs font-mono-num font-medium text-stone-700 dark:text-stone-300 hover:text-[#B88E41]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#B88E41]" />
                  {settings.nahrePhone}
                </a>
              </div>

              <div className="pt-4 border-t border-stone-200/80 dark:border-stone-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Full-Day / 3-Hour / PG Bed</p>
                  <p className="font-mono-num text-lg font-semibold text-[#161412] dark:text-[#F4EFE6]">
                    ₹{(nhPricing?.fullDayRate ?? 800).toLocaleString('en-IN')}{' '}
                    <span className="text-xs font-normal text-stone-500">
                      · ₹{(nhPricing?.threeHourRate ?? 450).toLocaleString('en-IN')} (3h) · PG ₹
                      {(nhPricing?.pgBedRate ?? 350).toLocaleString('en-IN')}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate('nahre', { branch: 'nahre' })}
                    className="px-4 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                  >
                    Rooms &amp; PG
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('booking', { branch: 'nahre' })}
                    className="px-4 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    Book Nahre
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Stay Formats */}
      <section className="bg-[#EFE9DF]/65 dark:bg-[#181613] border-y border-stone-200 dark:border-stone-800 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
              Flexible Stays
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
              Designed Around Your Schedule
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl bg-white dark:bg-[#1E1C18] border border-stone-200/80 dark:border-stone-800 p-6 space-y-3">
              <Clock className="w-5 h-5 text-[#B88E41]" />
              <h3 className="font-display text-2xl font-semibold">3-Hour Express Stay</h3>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Ideal for transit travelers, quick rest, or freshening up between meetings at either branch with real-time slot verification.
              </p>
              <p className="font-mono-num text-xs font-semibold text-[#9A722C] dark:text-[#D4AF37]">
                From ₹{(nhPricing?.threeHourRate ?? 450).toLocaleString('en-IN')} / 3 hrs
              </p>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#1E1C18] border border-stone-200/80 dark:border-stone-800 p-6 space-y-3">
              <BedDouble className="w-5 h-5 text-[#B88E41]" />
              <h3 className="font-display text-2xl font-semibold">Full-Day Lodge Room</h3>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Standard 12:00 PM check-in to 11:00 AM next-day check-out. Fresh linens, electric kettle, Wi-Fi, and 24/7 front desk support.
              </p>
              <p className="font-mono-num text-xs font-semibold text-[#9A722C] dark:text-[#D4AF37]">
                Nahre ₹{(nhPricing?.fullDayRate ?? 800).toLocaleString('en-IN')} · Dhankawadi ₹
                {(dkPricing?.fullDayRate ?? 1200).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#1E1C18] border border-stone-200/80 dark:border-stone-800 p-6 space-y-3">
              <ShieldCheck className="w-5 h-5 text-[#B88E41]" />
              <h3 className="font-display text-2xl font-semibold">Nahre PG Beds</h3>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                5 dedicated PG rooms near Zeal College Chowk, each featuring 3 standard beds plus up to 2 optional extra beds when permitted.
              </p>
              <p className="font-mono-num text-xs font-semibold text-[#9A722C] dark:text-[#D4AF37]">
                5 PG Rooms · 15+ Beds Managed Live
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Preview & Guest Feedback */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl font-semibold">Inside Blossom Inn</h2>
            <button
              type="button"
              onClick={() => navigate('gallery')}
              className="text-xs font-semibold text-[#9A722C] dark:text-[#D4AF37] hover:underline"
            >
              Open Full Gallery
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {images.slice(0, 4).map((img) => (
              <div
                key={img.id}
                className="aspect-[4/3] rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800"
              >
                <LodgeImage src={img.url} alt={img.title} className="w-full h-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-3xl font-semibold">Guest Impressions</h2>
          <div className="space-y-4">
            {feedback.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {item.customerName}
                  </span>
                  <span className="flex items-center gap-1 font-mono-num text-xs text-[#B88E41]">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {item.rating.toFixed(1)}
                  </span>
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {item.branchId === 'dhankawadi' ? 'Dhankawadi Branch' : 'Nahre Branch'}
                </p>
                <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {item.comment}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
