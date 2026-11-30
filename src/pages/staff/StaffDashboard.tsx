import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BedDouble,
  Eye,
  Lock,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useLodge } from '../../context/LodgeContext';
import {
  Booking,
  BookingStatus,
  BookingType,
  BranchId,
  CustomerRecord,
  PaymentMethod,
  PaymentStatus,
} from '../../types/lodge';
import {
  addDaysToDateStr,
  calculateBookingPrice,
  computeFullDaySchedule,
  computeThreeHourSchedule,
  deriveLiveRoomStatus,
  formatShortCustomerName,
  isRoomAvailableForWindow,
  validateBookingPayload,
} from '../../utils/bookingLogic';
import {
  createBookingAtomic,
  fetchBranchOperationalData,
} from '../../services/lodgeService';

export function StaffDashboard() {
  const { staffProfile, rooms, pgRooms, pricing, locks, refreshCatalog, navigate } = useLodge();

  const [tab, setTab] = useState<'overview' | 'add-customer' | 'customers' | 'bookings' | 'rooms'>('overview');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [readOnlyRecord, setReadOnlyRecord] = useState<Booking | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Staff Customer Entry Form State
  const today = new Date().toISOString().slice(0, 10);
  const [entryBranch, setEntryBranch] = useState<BranchId>(staffProfile?.branchId || 'dhankawadi');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [address, setAddress] = useState('');
  const [bookingType, setBookingType] = useState<BookingType>('Full-Day');
  const [checkInDate, setCheckInDate] = useState(today);
  const [checkInTime, setCheckInTime] = useState('12:00');
  const [checkOutDate, setCheckOutDate] = useState(addDaysToDateStr(today, 1));
  const [roomId, setRoomId] = useState('');
  const [guestsCount, setGuestsCount] = useState(1);
  const [roomsCount, setRoomsCount] = useState(1);
  const [extraBeds, setExtraBeds] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [totalAmount, setTotalAmount] = useState(1200);
  const [advanceAmount, setAdvanceAmount] = useState(1200);
  const [bookingStatus, setBookingStatus] = useState<BookingStatus>('Checked In');
  const [specialNotes, setSpecialNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!staffProfile) return;
    setLoading(true);
    try {
      const data = await fetchBranchOperationalData(staffProfile.branchId);
      setBookings(data.bookings);
      setCustomers(data.customers);
    } finally {
      setLoading(false);
    }
  }, [staffProfile]);

  useEffect(() => {
    if (staffProfile) {
      setEntryBranch(staffProfile.branchId);
      void loadData();
    }
  }, [staffProfile, loadData]);

  const branchRooms = useMemo(
    () => rooms.filter((r) => r.branchId === (staffProfile?.branchId || entryBranch)),
    [rooms, staffProfile, entryBranch],
  );

  const entryPricing = useMemo(
    () => pricing.find((p) => p.branchId === entryBranch) || pricing[0],
    [pricing, entryBranch],
  );

  const schedule = useMemo(() => {
    if (bookingType === '3-Hour') {
      return { ...computeThreeHourSchedule(checkInDate, checkInTime), nights: 1 };
    }
    return computeFullDaySchedule(checkInDate, checkOutDate);
  }, [bookingType, checkInDate, checkInTime, checkOutDate]);

  useEffect(() => {
    const calc = calculateBookingPrice({
      bookingType,
      pricing: entryPricing,
      nights: schedule.nights,
      roomsCount,
      extraBeds,
      pgBedNumbers: bookingType === 'PG' ? [1] : [],
    });
    setTotalAmount(calc.totalAmount);
    setAdvanceAmount(calc.totalAmount);
  }, [bookingType, entryPricing, schedule.nights, roomsCount, extraBeds]);

  const availableEntryRooms = useMemo(() => {
    if (bookingType === 'PG') {
      return pgRooms.map((p) => ({ id: p.id, roomNumber: p.roomNumber, label: `${p.roomNumber} (PG)` }));
    }
    return rooms
      .filter((r) => r.branchId === entryBranch)
      .filter((r) => isRoomAvailableForWindow(r, schedule.startTimestamp, schedule.endTimestamp, locks).available)
      .map((r) => ({ id: r.id, roomNumber: r.roomNumber, label: `${r.roomNumber} — ${r.roomType}` }));
  }, [bookingType, pgRooms, rooms, entryBranch, schedule, locks]);

  useEffect(() => {
    if (!availableEntryRooms.some((r) => r.id === roomId)) {
      setRoomId(availableEntryRooms[0]?.id || '');
    }
  }, [availableEntryRooms, roomId]);

  if (!staffProfile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Staff Authorization Required</h1>
        <button
          type="button"
          onClick={() => navigate('staff-login')}
          className="px-6 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold"
        >
          Go to Staff Sign In
        </button>
      </div>
    );
  }

  const todayBookings = bookings.filter((b) => b.checkInDate === today || b.createdAt.startsWith(today));
  const occupiedCount = branchRooms.filter((r) => deriveLiveRoomStatus(r, locks) === 'Occupied').length;
  const availableCount = branchRooms.filter((r) => deriveLiveRoomStatus(r, locks) === 'Available').length;
  const checkInCount = bookings.filter((b) => b.bookingStatus === 'Checked In').length;
  const checkOutCount = bookings.filter((b) => b.bookingStatus === 'Checked Out').length;

  const filteredBookings = bookings.filter((b) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      b.customerName.toLowerCase().includes(q) ||
      b.customerMobile.toLowerCase().includes(q) ||
      b.roomNumber.toLowerCase().includes(q) ||
      b.bookingCode.toLowerCase().includes(q)
    );
  });

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    const chosen = availableEntryRooms.find((r) => r.id === roomId);
    if (!chosen) {
      setError('Please select an available room.');
      return;
    }

    const valid = validateBookingPayload({
      customerName: fullName,
      customerMobile: mobile,
      customerEmail: email,
      customerAadhaar: aadhaar,
      startTimestamp: schedule.startTimestamp,
      endTimestamp: schedule.endTimestamp,
      totalAmount,
    });
    if (!valid.valid) {
      setError(valid.error || 'Please check form fields.');
      return;
    }

    const remaining = Math.max(0, totalAmount - advanceAmount);
    const derivedPayStatus: PaymentStatus =
      advanceAmount >= totalAmount ? 'Paid' : advanceAmount > 0 ? 'Partially Paid' : 'Pending';

    setSubmitting(true);
    try {
      const created = await createBookingAtomic({
        customerName: fullName,
        customerMobile: mobile,
        customerEmail: email,
        customerAadhaar: aadhaar,
        customerAddress: address,
        branchId: entryBranch,
        roomId: chosen.id,
        roomNumber: chosen.roomNumber,
        bookingType,
        pgBedNumbers: bookingType === 'PG' ? [1] : undefined,
        extraBeds,
        guestsCount,
        roomsCount,
        checkInDate: schedule.checkInDate,
        checkInTime: schedule.checkInTime,
        checkOutDate: schedule.checkOutDate,
        checkOutTime: schedule.checkOutTime,
        startTimestamp: schedule.startTimestamp,
        endTimestamp: schedule.endTimestamp,
        totalAmount,
        advanceAmount,
        paymentMethod,
        paymentStatus: derivedPayStatus,
        bookingStatus,
        specialRequests: specialNotes,
        enteredByRole: 'staff',
        enteredByStaffId: staffProfile.staffId,
        enteredByStaffName: staffProfile.name,
      });

      setNotice(
        `Saved & locked record ${created.bookingCode} by ${staffProfile.name} (${staffProfile.staffId}). Staff cannot modify submitted records.`,
      );
      setFullName('');
      setMobile('');
      setEmail('');
      setAadhaar('');
      setAddress('');
      setSpecialNotes('');
      await Promise.all([loadData(), refreshCatalog()]);
      setTab('customers');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save customer entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 pb-20">
      {/* Staff Header */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono-num text-[#9A722C] dark:text-[#D4AF37] font-semibold">
            STAFF ID: {staffProfile.staffId} · BRANCH: {staffProfile.branchId.toUpperCase()}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-0.5">
            Staff Operations — {staffProfile.name}
          </h1>
          <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1.5 mt-1">
            <Lock className="w-3.5 h-3.5" />
            Data-entry mode: submitted customer &amp; booking records are locked for editing or deletion.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTab('add-customer')}
          className="px-4 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold flex items-center gap-2 self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Customers', val: customers.length },
          { label: "Today's Bookings", val: todayBookings.length },
          { label: 'Occupied Rooms', val: occupiedCount },
          { label: 'Available Rooms', val: availableCount },
          { label: 'Checked In', val: checkInCount },
          { label: 'Checked Out', val: checkOutCount },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-4"
          >
            <p className="text-xs text-stone-500 dark:text-stone-400">{kpi.label}</p>
            <p className="font-mono-num text-2xl font-semibold mt-1">{kpi.val}</p>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-[#191714] p-1.5 rounded-xl overflow-x-auto no-scrollbar flex-nowrap md:flex-wrap">
        {[
          { id: 'overview' as const, label: 'Overview' },
          { id: 'add-customer' as const, label: 'Add Customer Form' },
          { id: 'customers' as const, label: 'Customer List (Read-Only)' },
          { id: 'bookings' as const, label: 'Booking List' },
          { id: 'rooms' as const, label: 'Room Availability' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id
                ? 'bg-white dark:bg-[#2A2622] text-stone-900 dark:text-stone-100 shadow-sm'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Overview */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
              <Users className="w-5 h-5 text-[#B88E41]" />
              Today&apos;s Customer List
            </h2>
            {loading ? (
              <p className="text-xs text-stone-500">Loading records...</p>
            ) : todayBookings.length === 0 ? (
              <p className="text-xs text-stone-500">No bookings recorded today yet.</p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {todayBookings.slice(0, 8).map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-stone-900 dark:text-stone-100">
                        {formatShortCustomerName(b.customerName)} · Room {b.roomNumber}
                      </p>
                      <p className="font-mono-num text-stone-500">
                        {b.bookingCode} · {b.bookingStatus} · {b.paymentStatus}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReadOnlyRecord(b)}
                      className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 text-xs font-medium flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
              <BedDouble className="w-5 h-5 text-[#B88E41]" />
              Branch Room Board ({staffProfile.branchId})
            </h2>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {branchRooms.map((r) => {
                const st = deriveLiveRoomStatus(r, locks);
                return (
                  <div
                    key={r.id}
                    className={`p-2 rounded-lg border text-center text-xs font-mono-num ${
                      st === 'Available'
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
                        : st === 'Occupied'
                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/20'
                        : 'border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20'
                    }`}
                  >
                    <div className="font-semibold">{r.roomNumber}</div>
                    <div className="text-[10px] opacity-80">{st}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Form */}
      {tab === 'add-customer' && (
        <form
          onSubmit={handleStaffSubmit}
          className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold">Staff Customer Entry Form</h2>
              <p className="text-xs text-stone-500">
                Auto-stamps Staff: {staffProfile.name} ({staffProfile.staffId}) · Locked immediately upon submit.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Customer Full Name *</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Customer Mobile Number *</label>
              <input
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Customer Email (optional)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Customer Aadhaar Number</label>
              <input
                maxLength={12}
                value={aadhaar}
                onChange={(e) => setAadhaar(e.target.value)}
                placeholder="12-digit Aadhaar"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Customer Address</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Branch</label>
              <select
                value={entryBranch}
                onChange={(e) => setEntryBranch(e.target.value as BranchId)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm"
              >
                <option value="dhankawadi">Dhankawadi</option>
                <option value="nahre">Nahre</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Booking Type</label>
              <select
                value={bookingType}
                onChange={(e) => setBookingType(e.target.value as BookingType)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm"
              >
                <option value="Full-Day">Full Day (12 PM → 11 AM)</option>
                <option value="3-Hour">3 Hours</option>
                {entryBranch === 'nahre' && <option value="PG">PG</option>}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Room Number (Available)</label>
              <select
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm font-mono-num"
              >
                {availableEntryRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Check-in Date</label>
              <input
                type="date"
                value={checkInDate}
                onChange={(e) => {
                  setCheckInDate(e.target.value);
                  if (checkOutDate <= e.target.value) setCheckOutDate(addDaysToDateStr(e.target.value, 1));
                }}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Check-in Time</label>
              <input
                type="time"
                readOnly={bookingType !== '3-Hour'}
                value={bookingType === '3-Hour' ? checkInTime : '12:00'}
                onChange={(e) => setCheckInTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Check-out Date</label>
              <input
                type="date"
                readOnly={bookingType === '3-Hour'}
                value={schedule.checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Guests / Rooms / Extra Beds</label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  value={guestsCount}
                  onChange={(e) => setGuestsCount(Number(e.target.value) || 1)}
                  title="Guests"
                  className="px-2 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
                />
                <input
                  type="number"
                  min={1}
                  value={roomsCount}
                  onChange={(e) => setRoomsCount(Number(e.target.value) || 1)}
                  title="Rooms"
                  className="px-2 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
                />
                <input
                  type="number"
                  min={0}
                  value={extraBeds}
                  onChange={(e) => setExtraBeds(Number(e.target.value) || 0)}
                  title="Extra Beds"
                  className="px-2 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Payment Type</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="OYO">OYO / Online</option>
                <option value="Online">Online</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Booking / Check-In Status</label>
              <select
                value={bookingStatus}
                onChange={(e) => setBookingStatus(e.target.value as BookingStatus)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm"
              >
                <option value="Checked In">Checked In</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Total Amount (₹)</label>
              <input
                type="number"
                readOnly
                value={totalAmount}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Advance Payment (₹)</label>
              <input
                type="number"
                min={0}
                max={totalAmount}
                value={advanceAmount}
                onChange={(e) => setAdvanceAmount(Math.min(totalAmount, Math.max(0, Number(e.target.value) || 0)))}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Remaining Payment (₹)</label>
              <input
                type="number"
                readOnly
                value={Math.max(0, totalAmount - advanceAmount)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 text-sm font-mono-num"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium mb-1">Special Notes</label>
              <input
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                placeholder="ID verification remarks, special guest note..."
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-lg bg-[#B88E41] hover:bg-[#A07A33] text-white text-sm font-semibold disabled:opacity-50"
          >
            {submitting ? 'Saving Locked Record...' : 'Submit & Lock Customer Record'}
          </button>
        </form>
      )}

      {/* Customer List / Booking List */}
      {(tab === 'customers' || tab === 'bookings') && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold">
              {tab === 'customers' ? 'Customer Records (Read-Only)' : 'Branch Bookings'}
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search name, mobile, room..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <tr>
                  <th className="py-2.5 px-2">Booking ID</th>
                  <th className="py-2.5 px-2">Customer</th>
                  <th className="py-2.5 px-2">Mobile</th>
                  <th className="py-2.5 px-2">Room</th>
                  <th className="py-2.5 px-2">Dates</th>
                  <th className="py-2.5 px-2">Payment</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-stone-50 dark:hover:bg-stone-800/40">
                    <td className="py-2.5 px-2 font-mono-num font-semibold">{b.bookingCode}</td>
                    <td className="py-2.5 px-2 font-medium">
                      {tab === 'customers' ? formatShortCustomerName(b.customerName) : b.customerName}
                    </td>
                    <td className="py-2.5 px-2 font-mono-num">{b.customerMobile}</td>
                    <td className="py-2.5 px-2 font-mono-num">{b.roomNumber}</td>
                    <td className="py-2.5 px-2 font-mono-num">
                      {b.checkInDate} → {b.checkOutDate}
                    </td>
                    <td className="py-2.5 px-2 font-mono-num">
                      ₹{b.totalAmount} · {b.paymentStatus}
                    </td>
                    <td className="py-2.5 px-2">{b.bookingStatus}</td>
                    <td className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => setReadOnlyRecord(b)}
                        className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredBookings.length === 0 && (
              <p className="text-center py-8 text-xs text-stone-500">No matching records found.</p>
            )}
          </div>
        </div>
      )}

      {/* Room Availability Tab */}
      {tab === 'rooms' && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            Room Availability — {staffProfile.branchId} (View Only)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {branchRooms.map((r) => {
              const st = deriveLiveRoomStatus(r, locks);
              return (
                <div
                  key={r.id}
                  className="rounded-xl border border-stone-200 dark:border-stone-800 p-3 space-y-1"
                >
                  <div className="font-mono-num text-sm font-semibold">{r.roomNumber}</div>
                  <div className="text-[11px] text-stone-500">{r.roomType}</div>
                  <div className="text-xs font-semibold">{st}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Strictly Read-Only Customer Record Modal */}
      {readOnlyRecord && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#191714] border border-stone-200 dark:border-stone-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
              <div>
                <p className="text-xs font-mono-num text-[#B88E41]">READ-ONLY RECORD · LOCKED FOR STAFF</p>
                <h3 className="font-display text-2xl font-semibold">{readOnlyRecord.customerName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setReadOnlyRecord(null)}
                aria-label="Close record"
                className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-stone-500">Booking ID</span>
                <p className="font-mono-num font-semibold">{readOnlyRecord.bookingCode}</p>
              </div>
              <div>
                <span className="text-stone-500">Mobile</span>
                <p className="font-mono-num font-semibold">{readOnlyRecord.customerMobile}</p>
              </div>
              <div>
                <span className="text-stone-500">Aadhaar</span>
                <p className="font-mono-num">{readOnlyRecord.customerAadhaar || 'Not provided'}</p>
              </div>
              <div>
                <span className="text-stone-500">Branch &amp; Room</span>
                <p className="font-mono-num capitalize">
                  {readOnlyRecord.branchId} · {readOnlyRecord.roomNumber}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-stone-500">Address</span>
                <p>{readOnlyRecord.customerAddress || 'Not provided'}</p>
              </div>
              <div>
                <span className="text-stone-500">Stay Dates</span>
                <p className="font-mono-num">
                  {readOnlyRecord.checkInDate} {readOnlyRecord.checkInTime} → {readOnlyRecord.checkOutDate}{' '}
                  {readOnlyRecord.checkOutTime}
                </p>
              </div>
              <div>
                <span className="text-stone-500">Payment</span>
                <p className="font-mono-num">
                  ₹{readOnlyRecord.totalAmount} ({readOnlyRecord.paymentMethod} · {readOnlyRecord.paymentStatus})
                </p>
              </div>
              <div>
                <span className="text-stone-500">Entered By Staff</span>
                <p>
                  {readOnlyRecord.enteredByStaffName || readOnlyRecord.enteredByRole}{' '}
                  {readOnlyRecord.enteredByStaffId ? `(${readOnlyRecord.enteredByStaffId})` : ''}
                </p>
              </div>
              <div>
                <span className="text-stone-500">Booking Status</span>
                <p className="font-semibold">{readOnlyRecord.bookingStatus}</p>
              </div>
            </div>
            <p className="text-[11px] text-stone-500 pt-2 border-t border-stone-200 dark:border-stone-800">
              Only Super Admin can edit or delete submitted guest records.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
