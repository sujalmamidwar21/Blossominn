import { useState } from 'react';
import { BedDouble, Check, ExternalLink, MapPin, MessageCircle, Phone, Search } from 'lucide-react';
import { useLodge } from '../../context/LodgeContext';
import { BranchId, RoomStatus } from '../../types/lodge';
import { LodgeImage } from '../../components/LodgeImage';
import { deriveLiveRoomStatus, getAvailablePgBedsForWindow, computeFullDaySchedule } from '../../utils/bookingLogic';

export function BranchPage({ branchId }: { branchId: BranchId }) {
  const { branches, rooms, pgRooms, pricing, locks, settings, navigate } = useLodge();
  const [statusFilter, setStatusFilter] = useState<'All' | RoomStatus>('All');
  const [roomQuery, setRoomQuery] = useState('');
  const [acFilter, setAcFilter] = useState<'all' | 'ac' | 'non-ac'>('all');

  const branch = branches.find((b) => b.id === branchId)!;
  const branchRooms = rooms.filter((r) => r.branchId === branchId);
  const branchPricing = pricing.find((p) => p.branchId === branchId)!;

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySched = computeFullDaySchedule(todayStr);

  const roomsWithStatus = branchRooms.map((r) => ({
    room: r,
    liveStatus: deriveLiveRoomStatus(r, locks),
  }));

  const filteredRooms = roomsWithStatus.filter(({ room, liveStatus }) => {
    const statusOk = statusFilter === 'All' || liveStatus === statusFilter;
    const q = roomQuery.trim().toLowerCase();
    const queryOk =
      !q ||
      room.roomNumber.toLowerCase().includes(q) ||
      room.roomType.toLowerCase().includes(q);
    const isAcRoom = !room.roomType.toLowerCase().includes('non-ac') && !room.roomType.toLowerCase().includes('comfort standard');
    const acOk =
      acFilter === 'all' || (acFilter === 'ac' ? isAcRoom : !isAcRoom);
    return statusOk && queryOk && acOk;
  });

  const counts = {
    Available: roomsWithStatus.filter((x) => x.liveStatus === 'Available').length,
    Occupied: roomsWithStatus.filter((x) => x.liveStatus === 'Occupied').length,
    Reserved: roomsWithStatus.filter((x) => x.liveStatus === 'Reserved').length,
    Cleaning: roomsWithStatus.filter((x) => x.liveStatus === 'Cleaning').length,
    Maintenance: roomsWithStatus.filter((x) => x.liveStatus === 'Maintenance').length,
  };

  const badgeTone = (status: RoomStatus) => {
    switch (status) {
      case 'Available':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'Occupied':
        return 'text-rose-700 dark:text-rose-400';
      case 'Reserved':
        return 'text-amber-700 dark:text-amber-400';
      case 'Cleaning':
        return 'text-sky-700 dark:text-sky-400';
      default:
        return 'text-stone-500 dark:text-stone-400';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* Branch Header */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
            {branchId === 'dhankawadi' ? 'Dhankawadi Flagship · 16 Rooms' : 'Nahre Lodge & PG · 22 Rooms + 5 PG Suites'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
            {branch.name}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            {branch.description}
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-stone-600 dark:text-stone-300 pt-1">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#B88E41]" />
              {branchId === 'dhankawadi' ? settings.dhankawadiAddress : settings.nahreAddress}
            </span>
            <a
              href={`tel:${((branchId === 'dhankawadi' ? settings.dhankawadiPhone : settings.nahrePhone) || '').replace(/\s+/g, '')}`}
              className="flex items-center gap-1.5 font-mono-num hover:text-[#B88E41] font-medium"
            >
              <Phone className="w-4 h-4 text-[#B88E41]" />
              {branchId === 'dhankawadi' ? settings.dhankawadiPhone : settings.nahrePhone}
            </a>
          </div>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('booking', { branch: branchId })}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold hover:opacity-90 whitespace-nowrap"
            >
              Book {branch.shortName} Now
            </button>
            <a
              href={`https://wa.me/${branchId === 'dhankawadi' ? (settings.whatsappNumber || '918669948999') : '918669948994'}`}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-700 whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
            <a
              href={branchId === 'dhankawadi' ? settings.dhankawadiMapsUrl : settings.nahreMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] px-4 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              Directions
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-3 bg-[#FAF8F5] dark:bg-[#141210] rounded-xl border border-stone-200 dark:border-stone-800 p-5">
          <div>
            <p className="text-xs text-stone-500">Full-Day Stay</p>
            <p className="font-mono-num text-2xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
              ₹{branchPricing.fullDayRate.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-stone-500">12:00 PM → 11:00 AM</p>
          </div>
          <div>
            <p className="text-xs text-stone-500">3-Hour Express</p>
            <p className="font-mono-num text-2xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
              ₹{branchPricing.threeHourRate.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-stone-500">Flexible hourly check-in</p>
          </div>
          <div>
            <p className="text-xs text-stone-500">Extra Bed</p>
            <p className="font-mono-num text-lg font-semibold">
              ₹{branchPricing.extraBedRate.toLocaleString('en-IN')}
            </p>
          </div>
          <div>
            <p className="text-xs text-stone-500">Available Today</p>
            <p className="font-mono-num text-lg font-semibold text-emerald-700 dark:text-emerald-400">
              {counts.Available} / {branchRooms.length}
            </p>
          </div>
        </div>
      </div>

      {/* Live Room Availability Grid */}
      <div className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold">
            All {branchRooms.length} Rooms — Live Status
          </h2>
          <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-[#191714] p-1 rounded-lg overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap">
            {(['All', 'Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === st
                      ? 'bg-white dark:bg-[#2A2622] text-stone-900 dark:text-stone-100 shadow-sm'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
                  }`}
                >
                  {st} {st !== 'All' ? `(${counts[st]})` : ''}
                </button>
              ),
            )}
          </div>
        </div>

        {/* Search & AC Filter Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={roomQuery}
              onChange={(e) => setRoomQuery(e.target.value)}
              placeholder="Search room number (e.g. 101)..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#191714] text-base sm:text-xs"
            />
          </div>
          <div className="flex items-center gap-1 bg-stone-100 dark:bg-[#191714] p-1 rounded-lg self-start">
            {([
              { id: 'all', label: 'All Types' },
              { id: 'ac', label: 'AC Rooms' },
              { id: 'non-ac', label: 'Non-AC / Standard' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAcFilter(opt.id)}
                className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                  acFilter === opt.id
                    ? 'bg-white dark:bg-[#2A2622] text-stone-900 dark:text-stone-100 shadow-sm'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredRooms.map(({ room, liveStatus }) => (
            <div
              key={room.id}
              className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] flex flex-col"
            >
              <div className="aspect-[16/10] w-full overflow-hidden">
                <LodgeImage src={room.imageUrl} alt={`Room ${room.roomNumber}`} className="w-full h-full" />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num font-semibold text-stone-900 dark:text-stone-100">
                      Room {room.roomNumber}
                    </span>
                    <span className={`font-semibold ${badgeTone(liveStatus)}`}>{liveStatus}</span>
                  </div>
                  <p className="text-sm font-medium text-stone-800 dark:text-stone-200 mt-1">
                    {room.roomType}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    {room.beds} Bed · {room.extraBedAvailable ? 'Extra bed ready' : 'Standard'}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2">
                  <span className="font-mono-num text-sm font-semibold text-[#9A722C] dark:text-[#D4AF37]">
                    ₹{branchPricing.fullDayRate}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate('room-details', { branch: branchId, room })}
                      className="px-2.5 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 text-xs font-medium hover:bg-stone-50 dark:hover:bg-stone-800"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      disabled={liveStatus === 'Cleaning' || liveStatus === 'Maintenance'}
                      onClick={() => navigate('booking', { branch: branchId, room })}
                      className="px-3 py-1.5 rounded-md bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold disabled:opacity-40"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Nahre Additional PG Facilities */}
      {branchId === 'nahre' && (
        <div className="space-y-5 pt-4 border-t border-stone-200 dark:border-stone-800">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
                Additional PG Facilities — Nahre
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                5 Dedicated PG Rooms (3 Beds + Up to 2 Extra Beds Each)
              </h2>
            </div>
            <p className="font-mono-num text-xs text-stone-600 dark:text-stone-400">
              Bed Rate ₹{branchPricing.pgBedRate ?? 350} · Extra Bed ₹{branchPricing.pgExtraBedRate ?? 250} · Full PG Room ₹{branchPricing.pgRoomRate ?? 900}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {pgRooms.map((pg) => {
              const avail = getAvailablePgBedsForWindow(
                pg,
                todaySched.startTimestamp,
                todaySched.endTimestamp,
                locks,
              );
              return (
                <div
                  key={pg.id}
                  className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BedDouble className="w-5 h-5 text-[#B88E41]" />
                      <h3 className="font-display text-xl font-semibold">{pg.roomNumber}</h3>
                    </div>
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 font-mono-num">
                      {avail.availableStandardBeds.length}/{pg.standardBeds} Standard Free
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {[1, 2, 3].map((bNum) => {
                      const free = avail.availableStandardBeds.includes(bNum);
                      return (
                        <div
                          key={bNum}
                          className={`p-2 rounded-lg border text-center font-mono-num ${
                            free
                              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300'
                              : 'border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 text-stone-400'
                          }`}
                        >
                          Bed {bNum} {free ? <Check className="w-3 h-3 inline" /> : 'Booked'}
                        </div>
                      );
                    })}
                  </div>

                  <div className="text-xs text-stone-600 dark:text-stone-400 flex items-center justify-between">
                    <span>
                      Extra Beds ({pg.maxExtraBeds}):{' '}
                      {pg.extraBedsEnabled
                        ? `${avail.availableExtraBeds.length} available`
                        : 'Admin disabled'}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('booking', { branch: 'nahre' })}
                      className="font-semibold text-[#9A722C] dark:text-[#D4AF37] hover:underline"
                    >
                      Book PG Bed
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
