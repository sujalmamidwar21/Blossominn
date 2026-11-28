import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { AvailabilityLock, Booking, BranchId, CustomerRecord, PaymentRecord, PgRoom, Room } from '../../types/lodge';
import { addDaysToDateStr, deriveLiveRoomStatus } from '../../utils/bookingLogic';
import { downloadDailyReportPdf, exportBookingsCsv } from '../../utils/pdfExport';

interface Props {
  bookings: Booking[];
  customers: CustomerRecord[];
  payments: PaymentRecord[];
  rooms: Room[];
  pgRooms: PgRoom[];
  locks: AvailabilityLock[];
}

export function AdminAnalyticsPanel({
  bookings,
  customers,
  payments,
  rooms,
  pgRooms,
  locks,
}: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const [range, setRange] = useState<'today' | 'yesterday' | '7days' | 'month' | 'custom' | 'all'>('all');
  const [branchFilter, setBranchFilter] = useState<'all' | BranchId>('all');
  const [customStart, setCustomStart] = useState(addDaysToDateStr(today, -7));
  const [customEnd, setCustomEnd] = useState(today);

  const filteredBookings = useMemo(() => {
    const yesterday = addDaysToDateStr(today, -1);
    const sevenDaysAgo = addDaysToDateStr(today, -7);
    const monthPrefix = today.slice(0, 7);

    return bookings.filter((b) => {
      if (branchFilter !== 'all' && b.branchId !== branchFilter) return false;
      const d = b.checkInDate || b.createdAt.slice(0, 10);
      if (range === 'today') return d === today;
      if (range === 'yesterday') return d === yesterday;
      if (range === '7days') return d >= sevenDaysAgo && d <= today;
      if (range === 'month') return d.startsWith(monthPrefix);
      if (range === 'custom') return d >= customStart && d <= customEnd;
      return true;
    });
  }, [bookings, branchFilter, range, today, customStart, customEnd]);

  const filteredPayments = useMemo(() => {
    const ids = new Set(filteredBookings.map((b) => b.id));
    return payments.filter((p) => ids.has(p.bookingId));
  }, [payments, filteredBookings]);

  const activeRooms = rooms.filter((r) => branchFilter === 'all' || r.branchId === branchFilter);
  const availableRooms = activeRooms.filter((r) => deriveLiveRoomStatus(r, locks) === 'Available').length;
  const occupiedRooms = activeRooms.filter((r) => deriveLiveRoomStatus(r, locks) === 'Occupied').length;
  const totalPgBeds = pgRooms.reduce((acc, p) => acc + p.standardBeds + (p.extraBedsEnabled ? p.maxExtraBeds : 0), 0);
  const totalBeds = activeRooms.reduce((acc, r) => acc + r.beds, 0) + totalPgBeds;

  const nonCancelled = filteredBookings.filter((b) => b.bookingStatus !== 'Cancelled');
  const totalRevenue = nonCancelled.reduce((sum, b) => sum + b.totalAmount, 0);
  const todayRevenue = bookings
    .filter((b) => b.bookingStatus !== 'Cancelled' && b.checkInDate === today)
    .reduce((sum, b) => sum + b.totalAmount, 0);
  const monthRevenue = bookings
    .filter((b) => b.bookingStatus !== 'Cancelled' && b.checkInDate.startsWith(today.slice(0, 7)))
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const onlineTotal = filteredPayments
    .filter((p) => p.method === 'Online' || p.method === 'OYO')
    .reduce((s, p) => s + p.paidAmount, 0);
  const cashTotal = filteredPayments
    .filter((p) => p.method === 'Cash')
    .reduce((s, p) => s + p.paidAmount, 0);
  const upiTotal = filteredPayments
    .filter((p) => p.method === 'UPI')
    .reduce((s, p) => s + p.paidAmount, 0);

  const branchChartData = [
    {
      branch: 'Dhankawadi',
      revenue: bookings
        .filter((b) => b.branchId === 'dhankawadi' && b.bookingStatus !== 'Cancelled')
        .reduce((s, b) => s + b.totalAmount, 0),
      bookings: bookings.filter((b) => b.branchId === 'dhankawadi').length,
      occupied: rooms.filter((r) => r.branchId === 'dhankawadi' && deriveLiveRoomStatus(r, locks) === 'Occupied').length,
    },
    {
      branch: 'Nahre',
      revenue: bookings
        .filter((b) => b.branchId === 'nahre' && b.bookingStatus !== 'Cancelled')
        .reduce((s, b) => s + b.totalAmount, 0),
      bookings: bookings.filter((b) => b.branchId === 'nahre').length,
      occupied: rooms.filter((r) => r.branchId === 'nahre' && deriveLiveRoomStatus(r, locks) === 'Occupied').length,
    },
  ];

  const paymentPieData = [
    { name: 'Online / OYO', value: onlineTotal || 1 },
    { name: 'UPI', value: upiTotal || 1 },
    { name: 'Cash', value: cashTotal || 1 },
  ];
  const PIE_COLORS = ['#B88E41', '#16A34A', '#334155'];

  return (
    <div className="space-y-6">
      {/* Filter & Export Bar */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: '7days', label: 'Last 7 Days' },
            { id: 'month', label: 'This Month' },
            { id: 'custom', label: 'Custom' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                range === item.id
                  ? 'bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E]'
                  : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
              }`}
            >
              {item.label}
            </button>
          ))}
          {range === 'custom' && (
            <div className="flex items-center gap-2 ml-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
              />
              <span className="text-xs">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value as 'all' | BranchId)}
            className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-xs"
          >
            <option value="all">All Branches</option>
            <option value="dhankawadi">Dhankawadi</option>
            <option value="nahre">Nahre</option>
          </select>
          <button
            type="button"
            onClick={() => exportBookingsCsv(filteredBookings)}
            className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel/CSV
          </button>
          <button
            type="button"
            onClick={() => downloadDailyReportPdf(filteredBookings, `Filter: ${range.toUpperCase()}`)}
            className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            PDF Report
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Rooms', val: activeRooms.length },
          { label: 'PG Rooms (Nahre)', val: pgRooms.length },
          { label: 'Total Beds', val: totalBeds },
          { label: 'Available Rooms', val: availableRooms },
          { label: 'Occupied Rooms', val: occupiedRooms },
          { label: 'Cancelled Bookings', val: filteredBookings.filter((b) => b.bookingStatus === 'Cancelled').length },
          { label: 'Filtered Bookings', val: filteredBookings.length },
          { label: "Today's Bookings", val: bookings.filter((b) => b.checkInDate === today).length },
          { label: 'Total Customers', val: customers.length },
          { label: 'Filtered Revenue', val: `₹${totalRevenue.toLocaleString('en-IN')}` },
          { label: "Today's Revenue", val: `₹${todayRevenue.toLocaleString('en-IN')}` },
          { label: 'Monthly Revenue', val: `₹${monthRevenue.toLocaleString('en-IN')}` },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-4"
          >
            <p className="text-[11px] text-stone-500 dark:text-stone-400">{card.label}</p>
            <p className="font-mono-num text-xl font-semibold mt-1">{card.val}</p>
          </div>
        ))}
      </div>

      {/* Payment Breakdown Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-4 flex justify-between items-center">
          <span className="text-xs text-stone-500">Online / OYO Collected</span>
          <span className="font-mono-num text-base font-semibold">₹{onlineTotal.toLocaleString('en-IN')}</span>
        </div>
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-4 flex justify-between items-center">
          <span className="text-xs text-stone-500">UPI Collected</span>
          <span className="font-mono-num text-base font-semibold">₹{upiTotal.toLocaleString('en-IN')}</span>
        </div>
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-4 flex justify-between items-center">
          <span className="text-xs text-stone-500">Cash Collected</span>
          <span className="font-mono-num text-base font-semibold">₹{cashTotal.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 space-y-3">
          <h3 className="font-display text-xl font-semibold">Branch-Wise Revenue (₹)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" />
                <XAxis dataKey="branch" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#B88E41" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 space-y-3">
          <h3 className="font-display text-xl font-semibold">Payment Mix</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {paymentPieData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
