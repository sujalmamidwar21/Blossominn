import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../../firebase';
import { useLodge } from '../../context/LodgeContext';
import { Booking, BookingType, BranchId, PaymentMethod } from '../../types/lodge';
import {
  addDaysToDateStr,
  calculateBookingPrice,
  computeFullDaySchedule,
  computeThreeHourSchedule,
  getAvailablePgBedsForWindow,
  isRoomAvailableForWindow,
  validateBookingPayload,
} from '../../utils/bookingLogic';
import { createBookingAtomic, ensureCustomerProfile } from '../../services/lodgeService';
import { RazorpayModal } from '../../components/RazorpayModal';
import { BookingConfirmationModal } from '../../components/BookingConfirmationModal';

export function BookingPage() {
  const {
    selectedBranch,
    selectedRoom,
    bookingDraft,
    rooms,
    pgRooms,
    pricing,
    locks,
    firebaseUser,
    userProfile,
    refreshCatalog,
    refreshUserRole,
    navigate,
  } = useLodge();

  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = addDaysToDateStr(today, 1);

  const [branchId, setBranchId] = useState<BranchId>(selectedBranch);
  const [bookingType, setBookingType] = useState<BookingType>(bookingDraft?.bookingType || 'Full-Day');
  const [checkInDate, setCheckInDate] = useState(bookingDraft?.checkInDate || today);
  const [checkInTime, setCheckInTime] = useState('12:00');
  const [checkOutDate, setCheckOutDate] = useState(
    addDaysToDateStr(bookingDraft?.checkInDate || today, 1),
  );

  const [selectedRoomId, setSelectedRoomId] = useState<string>(selectedRoom?.id || '');
  const [selectedPgRoomId, setSelectedPgRoomId] = useState<string>(pgRooms[0]?.id || 'nh-pg-1');
  const [selectedPgBeds, setSelectedPgBeds] = useState<number[]>([1]);
  const [guestsCount, setGuestsCount] = useState(1);
  const [roomsCount, setRoomsCount] = useState(1);
  const [extraBeds, setExtraBeds] = useState(0);

  const [customerName, setCustomerName] = useState(userProfile?.fullName || firebaseUser?.displayName || '');
  const [customerMobile, setCustomerMobile] = useState(userProfile?.mobile || '');
  const [customerEmail, setCustomerEmail] = useState(userProfile?.email || firebaseUser?.email || '');
  const [customerAddress, setCustomerAddress] = useState(userProfile?.address || '');
  const [specialRequests, setSpecialRequests] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Online');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [razorpayOpen, setRazorpayOpen] = useState(false);
  const [pendingDraftCode, setPendingDraftCode] = useState('BIL-DRAFT');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (selectedRoom) {
      setBranchId(selectedRoom.branchId);
      setSelectedRoomId(selectedRoom.id);
    }
  }, [selectedRoom]);

  useEffect(() => {
    setBranchId(selectedBranch);
  }, [selectedBranch]);

  useEffect(() => {
    if (bookingDraft?.bookingType) {
      setBookingType(bookingDraft.bookingType);
    }
    if (bookingDraft?.checkInDate) {
      setCheckInDate(bookingDraft.checkInDate);
      setCheckOutDate(addDaysToDateStr(bookingDraft.checkInDate, 1));
    }
  }, [bookingDraft]);

  useEffect(() => {
    if (userProfile) {
      if (!customerName) setCustomerName(userProfile.fullName);
      if (!customerMobile && userProfile.mobile) setCustomerMobile(userProfile.mobile);
      if (!customerEmail) setCustomerEmail(userProfile.email);
      if (!customerAddress && userProfile.address) setCustomerAddress(userProfile.address);
    } else if (firebaseUser) {
      if (!customerName && firebaseUser.displayName) setCustomerName(firebaseUser.displayName);
      if (!customerEmail && firebaseUser.email) setCustomerEmail(firebaseUser.email);
    }
  }, [userProfile, firebaseUser]);

  // If branch switches away from nahre, PG booking is not offered
  useEffect(() => {
    if (branchId !== 'nahre' && bookingType === 'PG') {
      setBookingType('Full-Day');
    }
  }, [branchId, bookingType]);

  const branchPricing = useMemo(
    () => pricing.find((p) => p.branchId === branchId) || pricing[0],
    [pricing, branchId],
  );

  const schedule = useMemo(() => {
    if (bookingType === '3-Hour') {
      return { ...computeThreeHourSchedule(checkInDate, checkInTime), nights: 1 };
    }
    return computeFullDaySchedule(checkInDate, checkOutDate);
  }, [bookingType, checkInDate, checkInTime, checkOutDate]);

  const availableRooms = useMemo(() => {
    return rooms
      .filter((r) => r.branchId === branchId)
      .map((r) => ({
        room: r,
        avail: isRoomAvailableForWindow(r, schedule.startTimestamp, schedule.endTimestamp, locks),
      }));
  }, [rooms, branchId, schedule, locks]);

  const activeAvailableList = availableRooms.filter((x) => x.avail.available);

  useEffect(() => {
    if (bookingType !== 'PG') {
      const stillValid = activeAvailableList.some((x) => x.room.id === selectedRoomId);
      if (!stillValid) {
        setSelectedRoomId(activeAvailableList[0]?.room.id || '');
      }
    }
  }, [branchId, bookingType, activeAvailableList, selectedRoomId]);

  const activePgRoom = useMemo(
    () => pgRooms.find((p) => p.id === selectedPgRoomId) || pgRooms[0],
    [pgRooms, selectedPgRoomId],
  );

  const pgAvailability = useMemo(() => {
    if (!activePgRoom) return { availableStandardBeds: [], availableExtraBeds: [], occupiedBeds: [] };
    return getAvailablePgBedsForWindow(
      activePgRoom,
      schedule.startTimestamp,
      schedule.endTimestamp,
      locks,
    );
  }, [activePgRoom, schedule, locks]);

  const priceBreakdown = useMemo(() => {
    return calculateBookingPrice({
      bookingType,
      pricing: branchPricing,
      nights: schedule.nights,
      roomsCount,
      extraBeds: bookingType === 'PG' ? 0 : extraBeds,
      pgBedNumbers: bookingType === 'PG' ? selectedPgBeds : [],
    });
  }, [bookingType, branchPricing, schedule.nights, roomsCount, extraBeds, selectedPgBeds]);

  const togglePgBed = (bedNum: number) => {
    setSelectedPgBeds((prev) =>
      prev.includes(bedNum) ? prev.filter((b) => b !== bedNum) : [...prev, bedNum],
    );
  };

  const handleQuickGoogleSignIn = async () => {
    setError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureCustomerProfile({
        uid: cred.user.uid,
        fullName: cred.user.displayName || customerName || 'Guest',
        email: cred.user.email || customerEmail || '',
        mobile: customerMobile,
        address: customerAddress,
      });
      await refreshUserRole();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const finalizeBooking = async (paymentInfo?: { transactionId: string; paid: boolean }) => {
    setSubmitting(true);
    setError('');
    try {
      const serverCalcResp = await fetch('/api/bookings/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId,
          bookingType,
          checkInDate,
          checkInTime,
          checkOutDate,
          roomsCount,
          extraBeds: bookingType === 'PG' ? 0 : extraBeds,
          pgBedNumbers: bookingType === 'PG' ? selectedPgBeds : [],
          pricing: branchPricing,
          customerName,
          customerMobile,
          customerEmail,
        }),
      });
      const serverCalc = (await serverCalcResp.json()) as {
        totalAmount?: number;
        error?: string;
      };
      if (!serverCalcResp.ok) {
        throw new Error(serverCalc.error || 'Server validation failed.');
      }

      const authoritativeTotal = serverCalc.totalAmount ?? priceBreakdown.totalAmount;
      const roomObj =
        bookingType === 'PG'
          ? { id: activePgRoom.id, roomNumber: activePgRoom.roomNumber }
          : rooms.find((r) => r.id === selectedRoomId);

      if (!roomObj) {
        throw new Error('Please select an available room.');
      }

      const isPaidOnline = Boolean(paymentInfo?.paid);
      const created = await createBookingAtomic({
        userId: firebaseUser?.uid,
        customerName,
        customerMobile,
        customerEmail,
        customerAddress,
        branchId,
        roomId: roomObj.id,
        roomNumber: roomObj.roomNumber,
        bookingType,
        pgBedNumbers: bookingType === 'PG' ? selectedPgBeds : undefined,
        extraBeds: bookingType === 'PG' ? 0 : extraBeds,
        guestsCount,
        roomsCount,
        checkInDate: schedule.checkInDate,
        checkInTime: schedule.checkInTime,
        checkOutDate: schedule.checkOutDate,
        checkOutTime: schedule.checkOutTime,
        startTimestamp: schedule.startTimestamp,
        endTimestamp: schedule.endTimestamp,
        totalAmount: authoritativeTotal,
        advanceAmount: isPaidOnline ? authoritativeTotal : 0,
        paymentMethod,
        paymentStatus: isPaidOnline ? 'Paid' : 'Pending',
        bookingStatus: isPaidOnline ? 'Confirmed' : 'Pending',
        transactionId: paymentInfo?.transactionId,
        specialRequests,
        enteredByRole: 'customer',
      });

      await refreshCatalog();
      setConfirmedBooking(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firebaseUser) {
      setError('Please sign in with Google or your customer account below before confirming.');
      return;
    }

    if (bookingType === 'PG' && selectedPgBeds.length === 0) {
      setError('Please select at least one available PG bed.');
      return;
    }

    if (bookingType !== 'PG' && !selectedRoomId) {
      setError('No rooms are available for the selected branch and time window.');
      return;
    }

    const check = validateBookingPayload({
      customerName,
      customerMobile,
      customerEmail,
      startTimestamp: schedule.startTimestamp,
      endTimestamp: schedule.endTimestamp,
      totalAmount: priceBreakdown.totalAmount,
    });
    if (!check.valid) {
      setError(check.error || 'Please check your booking details.');
      return;
    }

    if (paymentMethod === 'Online') {
      setPendingDraftCode(`BIL-${branchId === 'dhankawadi' ? 'DK' : 'NH'}-${Date.now().toString().slice(-5)}`);
      setRazorpayOpen(true);
      return;
    }

    await finalizeBooking();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 sm:space-y-8">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
            Instant Room Reservation
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">
            Book Your Stay at Blossom Inn Lodge
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
          <span className="font-medium text-stone-900 dark:text-stone-100">1. Stay</span>
          <span aria-hidden="true">→</span>
          <span>2. Room</span>
          <span aria-hidden="true">→</span>
          <span>3. Guest &amp; Pay</span>
        </div>
      </div>

      {/* Mobile Live Total Jump Bar */}
      <div className="lg:hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-3.5 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            {branchId === 'dhankawadi' ? 'Dhankawadi' : 'Nahre'} · {bookingType}
          </p>
          <p className="font-mono-num text-lg font-semibold text-[#161412] dark:text-[#F4EFE6]">
            ₹{priceBreakdown.totalAmount.toLocaleString('en-IN')}
          </p>
        </div>
        <a
          href="#booking-summary"
          className="min-h-[40px] px-4 py-2 rounded-lg bg-[#B88E41] text-white text-xs font-semibold inline-flex items-center whitespace-nowrap"
        >
          Review &amp; Pay ↓
        </a>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: Branch & Stay Type */}
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold">1. Branch &amp; Stay Format</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['dhankawadi', 'nahre'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBranchId(b)}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    branchId === b
                      ? 'border-[#B88E41] bg-[#B88E41]/10'
                      : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/40'
                  }`}
                >
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {b === 'dhankawadi' ? 'Dhankawadi Branch' : 'Nahre Branch'}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 font-mono-num">
                    {b === 'dhankawadi'
                      ? `16 Rooms · ₹${pricing.find((p) => p.branchId === 'dhankawadi')?.fullDayRate ?? 1200} Full-Day`
                      : `22 Rooms + 5 PG · ₹${pricing.find((p) => p.branchId === 'nahre')?.fullDayRate ?? 800} Full-Day`}
                  </p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(['Full-Day', '3-Hour', ...(branchId === 'nahre' ? (['PG'] as const) : [])] as BookingType[]).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setBookingType(t)}
                    className={`py-2.5 px-4 rounded-lg border text-xs font-semibold transition-colors ${
                      bookingType === t
                        ? 'border-[#161412] dark:border-[#B88E41] bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E]'
                        : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {t === 'Full-Day'
                      ? 'Full-Day (12 PM → 11 AM)'
                      : t === '3-Hour'
                      ? '3-Hour Express'
                      : 'Nahre PG Bed'}
                  </button>
                ),
              )}
            </div>

            {/* Date & Time Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium mb-1">Check-in Date</label>
                <input
                  type="date"
                  min={today}
                  value={checkInDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCheckInDate(val);
                    if (checkOutDate <= val) setCheckOutDate(addDaysToDateStr(val, 1));
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Check-in Time</label>
                {bookingType === '3-Hour' ? (
                  <input
                    type="time"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
                  />
                ) : (
                  <input
                    type="text"
                    readOnly
                    value="12:00 PM"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 text-sm font-mono-num text-stone-500"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Check-out Date</label>
                {bookingType === '3-Hour' ? (
                  <input
                    type="text"
                    readOnly
                    value={schedule.checkOutDate}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 text-sm font-mono-num text-stone-500"
                  />
                ) : (
                  <input
                    type="date"
                    min={addDaysToDateStr(checkInDate, 1)}
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Check-out Time</label>
                <input
                  type="text"
                  readOnly
                  value={bookingType === '3-Hour' ? schedule.checkOutTime : '11:00 AM'}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 text-sm font-mono-num text-stone-500"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Room or PG Bed Selection */}
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">
                2. {bookingType === 'PG' ? 'Select PG Room & Bed' : 'Select Available Room'}
              </h2>
              {bookingType !== 'PG' && (
                <span className="text-xs font-mono-num text-emerald-700 dark:text-emerald-400 font-medium">
                  {activeAvailableList.length} Rooms Available
                </span>
              )}
            </div>

            {bookingType === 'PG' && activePgRoom ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {pgRooms.map((pg) => (
                    <button
                      key={pg.id}
                      type="button"
                      onClick={() => {
                        setSelectedPgRoomId(pg.id);
                        setSelectedPgBeds([]);
                      }}
                      className={`py-2.5 px-3 rounded-lg border text-xs font-mono-num font-semibold ${
                        activePgRoom.id === pg.id
                          ? 'border-[#B88E41] bg-[#B88E41]/10 text-[#9A722C] dark:text-[#D4AF37]'
                          : 'border-stone-200 dark:border-stone-700'
                      }`}
                    >
                      {pg.roomNumber}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
                    Choose Beds in {activePgRoom.roomNumber} (3 Standard + up to 2 Extra Beds):
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {[1, 2, 3].map((bNum) => {
                      const isFree = pgAvailability.availableStandardBeds.includes(bNum);
                      const checked = selectedPgBeds.includes(bNum);
                      return (
                        <button
                          key={bNum}
                          type="button"
                          disabled={!isFree}
                          onClick={() => togglePgBed(bNum)}
                          className={`px-4 py-2 rounded-lg border text-xs font-mono-num font-medium transition-colors ${
                            !isFree
                              ? 'border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 text-stone-400 cursor-not-allowed'
                              : checked
                              ? 'border-[#161412] bg-[#161412] text-white dark:border-[#B88E41] dark:bg-[#B88E41] dark:text-[#11100E]'
                              : 'border-stone-300 dark:border-stone-700'
                          }`}
                        >
                          Bed {bNum} (₹{branchPricing.pgBedRate ?? 350})
                        </button>
                      );
                    })}
                    {activePgRoom.extraBedsEnabled &&
                      [4, 5].map((bNum) => {
                        const isFree = pgAvailability.availableExtraBeds.includes(bNum);
                        const checked = selectedPgBeds.includes(bNum);
                        return (
                          <button
                            key={bNum}
                            type="button"
                            disabled={!isFree}
                            onClick={() => togglePgBed(bNum)}
                            className={`px-4 py-2 rounded-lg border text-xs font-mono-num font-medium transition-colors ${
                              !isFree
                                ? 'border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 text-stone-400 cursor-not-allowed'
                                : checked
                                ? 'border-[#161412] bg-[#161412] text-white dark:border-[#B88E41] dark:bg-[#B88E41] dark:text-[#11100E]'
                                : 'border-stone-300 dark:border-stone-700'
                            }`}
                          >
                            Extra Bed {bNum - 3} (₹{branchPricing.pgExtraBedRate ?? 250})
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">
                    Room Number (automatically filtered for zero overlap)
                  </label>
                  <select
                    value={selectedRoomId}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm font-mono-num"
                  >
                    {activeAvailableList.length === 0 ? (
                      <option value="">No rooms available for selected dates</option>
                    ) : (
                      activeAvailableList.map(({ room }) => (
                        <option key={room.id} value={room.id}>
                          Room {room.roomNumber} — {room.roomType}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Number of Guests</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={guestsCount}
                      onChange={(e) => setGuestsCount(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Number of Rooms</label>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, activeAvailableList.length)}
                      value={roomsCount}
                      onChange={(e) => setRoomsCount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Extra Beds (₹{branchPricing.extraBedRate}/bed)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={3}
                      value={extraBeds}
                      onChange={(e) => setExtraBeds(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Guest Details & Payment Method */}
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold">3. Guest Details &amp; Payment</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Customer Full Name *</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name as on ID"
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Mobile Number *</label>
                <input
                  required
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="guest@example.com"
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Address</label>
                <input
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="City / Street address"
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Special Requests</label>
              <input
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Early check-in note, ground floor preference, etc."
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-2">Payment Method</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(['Online', 'UPI', 'Cash', 'Other'] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      paymentMethod === m
                        ? 'border-[#B88E41] bg-[#B88E41]/10 text-[#9A722C] dark:text-[#D4AF37]'
                        : 'border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    {m === 'Online' ? 'Online (Razorpay)' : m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Summary Column */}
        <aside
          id="booking-summary"
          className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-5 lg:sticky lg:top-24 scroll-mt-20"
        >
          <h2 className="font-display text-2xl font-semibold">Reservation Summary</h2>

          <div className="space-y-2.5 text-sm border-y border-stone-200 dark:border-stone-800 py-4">
            <div className="flex justify-between">
              <span className="text-stone-500">Branch</span>
              <span className="font-medium">
                {branchId === 'dhankawadi' ? 'Dhankawadi' : 'Nahre'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Stay Type</span>
              <span className="font-medium">{bookingType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Check-In
              </span>
              <span className="font-mono-num">
                {schedule.checkInDate} · {schedule.checkInTime}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Check-Out
              </span>
              <span className="font-mono-num">
                {schedule.checkOutDate} · {schedule.checkOutTime}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Base Stay</span>
              <span className="font-mono-num">₹{priceBreakdown.baseAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Extra Beds</span>
              <span className="font-mono-num">₹{priceBreakdown.extraBedAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-stone-600 dark:text-stone-400">Total Amount</span>
            <span className="font-mono-num text-2xl font-semibold text-[#161412] dark:text-[#F4EFE6]">
              ₹{priceBreakdown.totalAmount.toLocaleString('en-IN')}
            </span>
          </div>

          {!firebaseUser && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-4 space-y-3">
              <p className="text-xs text-stone-700 dark:text-stone-300">
                Sign in so your booking, QR pass, and receipt are securely saved to your private account.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleQuickGoogleSignIn}
                  className="px-3.5 py-2 rounded-lg bg-[#161412] text-white text-xs font-semibold"
                >
                  Continue with Google
                </button>
                <button
                  type="button"
                  onClick={() => navigate('customer-login')}
                  className="px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold"
                >
                  Email Login
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-lg bg-[#B88E41] hover:bg-[#A07A33] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {paymentMethod === 'Online' ? <Lock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            {submitting
              ? 'Confirming Reservation...'
              : paymentMethod === 'Online'
              ? 'Proceed to Pay (Razorpay Test)'
              : 'Confirm Booking'}
          </button>

          <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#B88E41] shrink-0" />
            Overlap-protected real-time room lock &amp; instant PDF receipt.
          </p>
        </aside>
      </form>

      <RazorpayModal
        open={razorpayOpen}
        amount={priceBreakdown.totalAmount}
        bookingCode={pendingDraftCode}
        customerName={customerName}
        customerEmail={customerEmail}
        customerMobile={customerMobile}
        onClose={() => setRazorpayOpen(false)}
        onSuccess={(res) => {
          setRazorpayOpen(false);
          void finalizeBooking({ transactionId: res.transactionId, paid: true });
        }}
      />

      <BookingConfirmationModal
        booking={confirmedBooking}
        onClose={() => {
          setConfirmedBooking(null);
          navigate('my-bookings');
        }}
      />
    </div>
  );
}
