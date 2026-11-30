import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  LogOut,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLodge } from '../../context/LodgeContext';
import {
  ActivityLog,
  Booking,
  BookingStatus,
  BranchId,
  CustomerRecord,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PgRoom,
  PriceHistoryEntry,
  PricingConfig,
  Room,
  RoomStatus,
  SiteSettings,
  StaffMember,
  WebsiteImage,
} from '../../types/lodge';
import {
  adminCreateStaff,
  adminDeleteBooking,
  adminDeleteCustomer,
  adminDeleteRoom,
  adminDeleteStaff,
  adminDeleteWebsiteImage,
  adminSavePgRoom,
  adminSaveRoom,
  adminSaveSettings,
  adminUpdateBooking,
  adminUpdateCustomer,
  adminUpdatePayment,
  adminUpdatePricing,
  adminUpdateStaff,
  adminUploadOrSaveImage,
  fetchAdminDashboardData,
} from '../../services/lodgeService';
import { AdminAnalyticsPanel } from './AdminAnalyticsPanel';
import { LodgeImage } from '../../components/LodgeImage';

type AdminTab =
  | 'analytics'
  | 'bookings'
  | 'customers'
  | 'rooms'
  | 'pg'
  | 'staff'
  | 'pricing'
  | 'images'
  | 'payments'
  | 'settings'
  | 'logs';

export function AdminDashboard() {
  const {
    isAdmin,
    firebaseUser,
    rooms,
    pgRooms,
    pricing,
    images,
    settings,
    locks,
    refreshCatalog,
    navigate,
    logout,
  } = useLodge();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Editable modals / forms state
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null);
  const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);

  // Add Room Form
  const [newRoomBranch, setNewRoomBranch] = useState<BranchId>('dhankawadi');
  const [newRoomNum, setNewRoomNum] = useState('');
  const [newRoomType, setNewRoomType] = useState('Deluxe AC Suite');
  const [newRoomPrice, setNewRoomPrice] = useState(1200);

  // Add Staff Form
  const [stfName, setStfName] = useState('');
  const [stfId, setStfId] = useState('');
  const [stfUser, setStfUser] = useState('');
  const [stfPass, setStfPass] = useState('');
  const [stfGoogleEmail, setStfGoogleEmail] = useState('');
  const [stfBranch, setStfBranch] = useState<BranchId>('dhankawadi');

  // Pricing Form
  const [pricingDrafts, setPricingDrafts] = useState<PricingConfig[]>(pricing);

  // Image Upload Form
  const [imgFile, setImgFile] = useState<File | undefined>(undefined);
  const [imgUrl, setImgUrl] = useState('');
  const [imgBranch, setImgBranch] = useState<BranchId | 'all'>('all');
  const [imgCategory, setImgCategory] = useState<WebsiteImage['category']>('room');
  const [imgTitle, setImgTitle] = useState('');
  const [imgDesc, setImgDesc] = useState('');
  const [imgIsHero, setImgIsHero] = useState(false);

  // Settings Draft
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(settings);

  useEffect(() => {
    setPricingDrafts(pricing);
  }, [pricing]);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const loadAll = useCallback(async () => {
    if (!firebaseUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchAdminDashboardData();
      setBookings(data.bookings);
      setCustomers(data.customers);
      setPayments(data.payments);
      setStaffList(data.staff);
      setPriceHistory(data.priceHistory);
      setActivityLogs(data.activityLogs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load admin Firestore collections.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (isAdmin) {
      void loadAll();
    }
  }, [isAdmin, loadAll]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Super Admin Access Required</h1>
        <button
          type="button"
          onClick={() => navigate('admin-login')}
          className="px-6 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold"
        >
          Go to Admin Login
        </button>
      </div>
    );
  }

  const notify = (msg: string) => {
    setErrorMsg('');
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  const handleBookingStatus = async (b: Booking, nextStatus: BookingStatus) => {
    await adminUpdateBooking(b.id, { bookingStatus: nextStatus, branchId: b.branchId });
    notify(`Booking ${b.bookingCode} updated to ${nextStatus}.`);
    await Promise.all([loadAll(), refreshCatalog()]);
  };

  const handleSaveBookingEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    await adminUpdateBooking(editingBooking.id, {
      customerName: editingBooking.customerName,
      customerMobile: editingBooking.customerMobile,
      roomNumber: editingBooking.roomNumber,
      bookingStatus: editingBooking.bookingStatus,
      totalAmount: editingBooking.totalAmount,
      branchId: editingBooking.branchId,
      specialRequests: editingBooking.specialRequests,
    });
    setEditingBooking(null);
    notify('Booking updated.');
    await Promise.all([loadAll(), refreshCatalog()]);
  };

  const handleSaveCustomerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    await adminUpdateCustomer(editingCustomer.id, {
      fullName: editingCustomer.fullName,
      mobile: editingCustomer.mobile,
      email: editingCustomer.email,
      aadhaar: editingCustomer.aadhaar,
      address: editingCustomer.address,
      branchId: editingCustomer.branchId,
    });
    setEditingCustomer(null);
    notify('Customer record updated.');
    await loadAll();
  };

  const handleSavePaymentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    await adminUpdatePayment(editingPayment, {
      paidAmount: editingPayment.paidAmount,
      status: editingPayment.status,
      method: editingPayment.method,
      transactionId: editingPayment.transactionId,
    });
    setEditingPayment(null);
    notify(`Payment ${editingPayment.bookingCode} verified/updated.`);
    await loadAll();
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomNum.trim()) return;
    const id = `${newRoomBranch === 'dhankawadi' ? 'dk' : 'nh'}-${newRoomNum.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;
    const room: Room = {
      id,
      branchId: newRoomBranch,
      roomNumber: newRoomNum.trim().toUpperCase(),
      roomType: newRoomType,
      price: newRoomPrice,
      threeHourPrice: Math.round(newRoomPrice / 2),
      beds: 1,
      extraBedAvailable: true,
      status: 'Available',
      amenities: ['Queen Bed', 'Wi-Fi', 'Attached Bath', 'TV'],
      updatedAt: new Date().toISOString(),
    };
    await adminSaveRoom(room);
    setNewRoomNum('');
    notify(`Room ${room.roomNumber} saved.`);
    await refreshCatalog();
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const res = await adminCreateStaff({
        name: stfName,
        staffId: stfId,
        username: stfUser,
        password: stfPass,
        branchId: stfBranch,
        googleEmail: stfGoogleEmail,
      });
      setStfName('');
      setStfId('');
      setStfUser('');
      setStfPass('');
      setStfGoogleEmail('');
      notify(res.note ? `Staff created. ${res.note}` : `Staff ${res.staff.staffId} provisioned.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create staff.');
    }
  };

  const handleSavePricing = async (draft: PricingConfig) => {
    const prev = pricing.find((p) => p.branchId === draft.branchId) || draft;
    await adminUpdatePricing(prev, draft);
    notify(`Updated ${draft.branchId} pricing & recorded history.`);
    await Promise.all([loadAll(), refreshCatalog()]);
  };

  const handleUploadImage = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await adminUploadOrSaveImage({
        file: imgFile,
        imageUrl: imgUrl,
        branchId: imgBranch,
        category: imgCategory,
        title: imgTitle,
        description: imgDesc,
        isHero: imgIsHero,
      });
      setImgFile(undefined);
      setImgUrl('');
      setImgTitle('');
      setImgDesc('');
      notify('Image added to website gallery.');
      await Promise.all([loadAll(), refreshCatalog()]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    }
  };

  const handleExportJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      rooms,
      pgRooms,
      pricing,
      settings,
      bookings,
      customers,
      payments,
      staff: staffList,
      priceHistory,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BlossomInn_Full_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredBookings = bookings.filter((b) => {
    const q = searchTerm.toLowerCase();
    return (
      !q ||
      b.customerName.toLowerCase().includes(q) ||
      b.customerMobile.includes(q) ||
      b.bookingCode.toLowerCase().includes(q) ||
      b.roomNumber.toLowerCase().includes(q)
    );
  });

  const filteredCustomers = customers.filter((c) => {
    const q = searchTerm.toLowerCase();
    return (
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.mobile.includes(q) ||
      (c.aadhaar || '').includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 pb-20">
      {/* Header */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#141210] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
            Super Admin Console
          </p>
          <h1 className="font-display text-3xl font-semibold">Blossom Inn Management Suite</h1>
          {!firebaseUser && (
            <p className="text-xs text-amber-300 mt-1">
              Running in Passcode Console mode. Sign in with Admin Google account for live Firestore writes.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJsonBackup}
            className="px-3.5 py-2 rounded-lg border border-stone-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-white/10"
          >
            <Database className="w-3.5 h-3.5 text-[#D4AF37]" />
            Backup JSON
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-3.5 py-2 rounded-lg bg-white/10 text-xs font-semibold flex items-center gap-1.5 hover:bg-white/20"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-1.5 bg-stone-100 dark:bg-[#191714] p-1.5 rounded-xl overflow-x-auto no-scrollbar flex-nowrap lg:flex-wrap">
        {([
          { id: 'analytics', label: 'Analytics & Reports' },
          { id: 'bookings', label: `Bookings (${bookings.length})` },
          { id: 'customers', label: `Customers (${customers.length})` },
          { id: 'rooms', label: `Rooms (${rooms.length})` },
          { id: 'pg', label: `PG Suites (${pgRooms.length})` },
          { id: 'staff', label: `Staff (${staffList.length})` },
          { id: 'pricing', label: 'Price Management' },
          { id: 'images', label: 'Image Management' },
          { id: 'payments', label: 'Payments' },
          { id: 'settings', label: 'Website Settings' },
          { id: 'logs', label: 'Activity Logs' },
        ] as Array<{ id: AdminTab; label: string }>).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id
                ? 'bg-white dark:bg-[#2A2622] text-stone-900 dark:text-stone-100 shadow-sm'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {tab === 'analytics' && (
        <AdminAnalyticsPanel
          bookings={bookings}
          customers={customers}
          payments={payments}
          rooms={rooms}
          pgRooms={pgRooms}
          locks={locks}
        />
      )}

      {/* Bookings Management */}
      {tab === 'bookings' && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold">Booking Management</h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search guest, code, room..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <tr>
                  <th className="py-2.5 px-2">Booking ID</th>
                  <th className="py-2.5 px-2">Guest</th>
                  <th className="py-2.5 px-2">Branch / Room</th>
                  <th className="py-2.5 px-2">Schedule</th>
                  <th className="py-2.5 px-2">Amount</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {filteredBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-2 font-mono-num font-semibold">{b.bookingCode}</td>
                    <td className="py-2.5 px-2">
                      <div className="font-medium">{b.customerName}</div>
                      <div className="font-mono-num text-[11px] text-stone-500">{b.customerMobile}</div>
                    </td>
                    <td className="py-2.5 px-2 capitalize font-mono-num">
                      {b.branchId} · {b.roomNumber} ({b.bookingType})
                    </td>
                    <td className="py-2.5 px-2 font-mono-num">
                      {b.checkInDate} → {b.checkOutDate}
                    </td>
                    <td className="py-2.5 px-2 font-mono-num">
                      ₹{b.totalAmount} · {b.paymentStatus}
                    </td>
                    <td className="py-2.5 px-2 font-semibold">{b.bookingStatus}</td>
                    <td className="py-2.5 px-2 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleBookingStatus(b, 'Checked In')}
                        className="px-2 py-1 rounded bg-emerald-600 text-white"
                      >
                        Check In
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleBookingStatus(b, 'Checked Out')}
                        className="px-2 py-1 rounded bg-sky-700 text-white"
                      >
                        Check Out
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingBooking(b)}
                        className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void adminDeleteBooking(b.id, b.branchId).then(loadAll)}
                        className="px-2 py-1 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && filteredBookings.length === 0 && (
              <p className="text-center py-8 text-xs text-stone-500">No bookings recorded yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Customer Management */}
      {tab === 'customers' && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold">Customer Management</h2>
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, mobile, Aadhaar..."
              className="w-full sm:w-72 px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <tr>
                  <th className="py-2 px-2">Full Name</th>
                  <th className="py-2 px-2">Mobile</th>
                  <th className="py-2 px-2">Aadhaar</th>
                  <th className="py-2 px-2">Branch</th>
                  <th className="py-2 px-2">Staff Source</th>
                  <th className="py-2 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {filteredCustomers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-2 font-medium">{c.fullName}</td>
                    <td className="py-2.5 px-2 font-mono-num">{c.mobile}</td>
                    <td className="py-2.5 px-2 font-mono-num">{c.aadhaar || '—'}</td>
                    <td className="py-2.5 px-2 capitalize">{c.branchId}</td>
                    <td className="py-2.5 px-2">{c.enteredByStaffId || 'Online Guest'}</td>
                    <td className="py-2.5 px-2 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setEditingCustomer(c)}
                        className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void adminDeleteCustomer(c.id, c.branchId).then(loadAll)}
                        className="px-2.5 py-1 rounded text-red-600"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Room Management */}
      {tab === 'rooms' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddRoom}
            className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Branch</label>
              <select
                value={newRoomBranch}
                onChange={(e) => setNewRoomBranch(e.target.value as BranchId)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-xs"
              >
                <option value="dhankawadi">Dhankawadi</option>
                <option value="nahre">Nahre</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Room Number</label>
              <input
                required
                value={newRoomNum}
                onChange={(e) => setNewRoomNum(e.target.value)}
                placeholder="e.g., D-117"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Room Type</label>
              <input
                value={newRoomType}
                onChange={(e) => setNewRoomType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Rate (₹)</label>
              <input
                type="number"
                value={newRoomPrice}
                onChange={(e) => setNewRoomPrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
              />
            </div>
            <button
              type="submit"
              className="py-2 px-4 rounded-lg bg-[#B88E41] text-white text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add Room
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {rooms.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num font-semibold text-sm">
                    {r.roomNumber} ({r.branchId})
                  </span>
                  <button
                    type="button"
                    onClick={() => void adminDeleteRoom(r).then(refreshCatalog)}
                    className="text-red-500 hover:text-red-700"
                    aria-label={`Delete ${r.roomNumber}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-stone-500">{r.roomType}</p>
                <select
                  value={r.status}
                  onChange={(e) =>
                    void adminSaveRoom({ ...r, status: e.target.value as RoomStatus }).then(refreshCatalog)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-xs"
                >
                  {(['Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance'] as RoomStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ),
                  )}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PG Management */}
      {tab === 'pg' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pgRooms.map((pg: PgRoom) => (
            <div
              key={pg.id}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-semibold">{pg.roomNumber} (Nahre)</h3>
                <select
                  value={pg.status}
                  onChange={(e) =>
                    void adminSavePgRoom({ ...pg, status: e.target.value as RoomStatus }).then(refreshCatalog)
                  }
                  className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-xs"
                >
                  {(['Available', 'Occupied', 'Cleaning', 'Maintenance'] as RoomStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-stone-500 font-mono-num">
                Standard Beds: {pg.standardBeds} · Max Extra Beds: {pg.maxExtraBeds}
              </p>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={pg.extraBedsEnabled}
                  onChange={(e) =>
                    void adminSavePgRoom({ ...pg, extraBedsEnabled: e.target.checked }).then(refreshCatalog)
                  }
                />
                Allow up to 2 Extra Beds in {pg.roomNumber}
              </label>
            </div>
          ))}
        </div>
      )}

      {/* Staff Management */}
      {tab === 'staff' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateStaff}
            className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-3.5"
          >
            <h2 className="font-display text-2xl font-semibold">Create Staff Account</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Staff Full Name *</label>
              <input
                required
                value={stfName}
                onChange={(e) => setStfName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Staff ID *</label>
                <input
                  required
                  value={stfId}
                  onChange={(e) => setStfId(e.target.value)}
                  placeholder="STF-DK-01"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Username *</label>
                <input
                  required
                  value={stfUser}
                  onChange={(e) => setStfUser(e.target.value)}
                  placeholder="rahul_dk"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={stfPass}
                onChange={(e) => setStfPass(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Staff Google Email (recommended)</label>
              <input
                type="email"
                value={stfGoogleEmail}
                onChange={(e) => setStfGoogleEmail(e.target.value)}
                placeholder="staff.name@gmail.com"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Assigned Branch</label>
              <select
                value={stfBranch}
                onChange={(e) => setStfBranch(e.target.value as BranchId)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm"
              >
                <option value="dhankawadi">Dhankawadi</option>
                <option value="nahre">Nahre</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#B88E41] text-white text-sm font-semibold"
            >
              Provision Staff Account
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">All Staff Accounts</h2>
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {staffList.map((s) => (
                <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-sm">
                      {s.name} <span className="font-mono-num text-[#B88E41]">({s.staffId})</span>
                    </p>
                    <p className="text-stone-500">
                      @{s.username} · {s.googleEmail || s.email} · Branch: {s.branchId}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={s.branchId}
                      onChange={(e) =>
                        void adminUpdateStaff(s, { branchId: e.target.value as BranchId }).then(loadAll)
                      }
                      className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210]"
                    >
                      <option value="dhankawadi">Dhankawadi</option>
                      <option value="nahre">Nahre</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void adminUpdateStaff(s, { active: !s.active }).then(loadAll)}
                      className={`px-2.5 py-1 rounded font-semibold ${
                        s.active ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {s.active ? 'Active' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void adminDeleteStaff(s).then(loadAll)}
                      className="text-red-600 px-2 py-1"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              {staffList.length === 0 && (
                <p className="py-6 text-xs text-stone-500">No staff provisioned yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Price Management */}
      {tab === 'pricing' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pricingDrafts.map((p, idx) => (
              <div
                key={p.branchId}
                className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4"
              >
                <h2 className="font-display text-2xl font-semibold capitalize">
                  {p.branchId} Branch Pricing
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-medium mb-1">Full-Day Rate (₹)</label>
                    <input
                      type="number"
                      value={p.fullDayRate}
                      onChange={(e) => {
                        const copy = [...pricingDrafts];
                        copy[idx] = { ...p, fullDayRate: Number(e.target.value) };
                        setPricingDrafts(copy);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">3-Hour Rate (₹)</label>
                    <input
                      type="number"
                      value={p.threeHourRate}
                      onChange={(e) => {
                        const copy = [...pricingDrafts];
                        copy[idx] = { ...p, threeHourRate: Number(e.target.value) };
                        setPricingDrafts(copy);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Extra Bed Rate (₹)</label>
                    <input
                      type="number"
                      value={p.extraBedRate}
                      onChange={(e) => {
                        const copy = [...pricingDrafts];
                        copy[idx] = { ...p, extraBedRate: Number(e.target.value) };
                        setPricingDrafts(copy);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent font-mono-num"
                    />
                  </div>
                  {p.branchId === 'nahre' && (
                    <>
                      <div>
                        <label className="block font-medium mb-1">PG Room Rate (₹)</label>
                        <input
                          type="number"
                          value={p.pgRoomRate ?? 900}
                          onChange={(e) => {
                            const copy = [...pricingDrafts];
                            copy[idx] = { ...p, pgRoomRate: Number(e.target.value) };
                            setPricingDrafts(copy);
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-medium mb-1">PG Bed Rate (₹)</label>
                        <input
                          type="number"
                          value={p.pgBedRate ?? 350}
                          onChange={(e) => {
                            const copy = [...pricingDrafts];
                            copy[idx] = { ...p, pgBedRate: Number(e.target.value) };
                            setPricingDrafts(copy);
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-medium mb-1">PG Extra Bed Rate (₹)</label>
                        <input
                          type="number"
                          value={p.pgExtraBedRate ?? 250}
                          onChange={(e) => {
                            const copy = [...pricingDrafts];
                            copy[idx] = { ...p, pgExtraBedRate: Number(e.target.value) };
                            setPricingDrafts(copy);
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent font-mono-num"
                        />
                      </div>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleSavePricing(p)}
                  className="px-5 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold"
                >
                  Save {p.branchId} Rates
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-3">
            <h3 className="font-display text-2xl font-semibold">Price Change History</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                  <tr>
                    <th className="py-2">Date</th>
                    <th className="py-2">Branch</th>
                    <th className="py-2">Category</th>
                    <th className="py-2">Old Price</th>
                    <th className="py-2">New Price</th>
                    <th className="py-2">Updated By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800 font-mono-num">
                  {priceHistory.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2">{new Date(h.createdAt).toLocaleString('en-IN')}</td>
                      <td className="py-2 capitalize">{h.branchId}</td>
                      <td className="py-2 font-sans">{h.category}</td>
                      <td className="py-2">₹{h.oldPrice}</td>
                      <td className="py-2 font-semibold text-[#B88E41]">₹{h.newPrice}</td>
                      <td className="py-2 font-sans">{h.updatedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Image Management */}
      {tab === 'images' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleUploadImage}
            className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-3.5"
          >
            <h2 className="font-display text-2xl font-semibold">Upload Lodge Image</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Upload File (Firebase Storage)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImgFile(e.target.files?.[0])}
                className="w-full text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Or Image URL</label>
              <input
                value={imgUrl}
                onChange={(e) => setImgUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium mb-1">Branch</label>
                <select
                  value={imgBranch}
                  onChange={(e) => setImgBranch(e.target.value as BranchId | 'all')}
                  className="w-full px-2 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-xs"
                >
                  <option value="all">All</option>
                  <option value="dhankawadi">Dhankawadi</option>
                  <option value="nahre">Nahre</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select
                  value={imgCategory}
                  onChange={(e) => setImgCategory(e.target.value as WebsiteImage['category'])}
                  className="w-full px-2 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-xs"
                >
                  <option value="hero">Hero Banner</option>
                  <option value="room">Room</option>
                  <option value="pg">PG Room</option>
                  <option value="exterior">Exterior</option>
                  <option value="interior">Interior</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Title *</label>
              <input
                required
                value={imgTitle}
                onChange={(e) => setImgTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Description</label>
              <input
                value={imgDesc}
                onChange={(e) => setImgDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={imgIsHero}
                onChange={(e) => setImgIsHero(e.target.checked)}
              />
              Set as Homepage Hero Image
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#B88E41] text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              Save Image
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {images.map((img) => (
              <div
                key={img.id}
                className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] flex flex-col"
              >
                <div className="aspect-[4/3]">
                  <LodgeImage src={img.url} alt={img.title} className="w-full h-full" />
                </div>
                <div className="p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="truncate">
                    <p className="font-semibold truncate">{img.title}</p>
                    <p className="text-stone-500 capitalize">
                      {img.branchId} · {img.category}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void adminDeleteWebsiteImage(img).then(refreshCatalog)}
                    className="p-1.5 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    aria-label={`Remove ${img.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment Management */}
      {tab === 'payments' && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 overflow-x-auto">
          <h2 className="font-display text-2xl font-semibold mb-4">Payment Reports &amp; Verification</h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
              <tr>
                <th className="py-2">Booking</th>
                <th className="py-2">Branch</th>
                <th className="py-2">Method</th>
                <th className="py-2">Total / Paid / Bal</th>
                <th className="py-2">Status</th>
                <th className="py-2">Transaction ID</th>
                <th className="py-2 text-right">Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 font-mono-num font-semibold">{p.bookingCode}</td>
                  <td className="py-2.5 capitalize">{p.branchId}</td>
                  <td className="py-2.5">{p.method}</td>
                  <td className="py-2.5 font-mono-num">
                    ₹{p.totalAmount} / ₹{p.paidAmount} / ₹{p.remainingAmount}
                  </td>
                  <td className="py-2.5 font-semibold">{p.status}</td>
                  <td className="py-2.5 font-mono-num">{p.transactionId || '—'}</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setEditingPayment(p)}
                      className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700"
                    >
                      Verify / Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Website Settings */}
      {tab === 'settings' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void adminSaveSettings(settingsDraft).then(() => {
              notify('Website settings saved.');
              void refreshCatalog();
            });
          }}
          className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4 max-w-4xl"
        >
          <h2 className="font-display text-2xl font-semibold">Website Content &amp; Contact Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium mb-1">Website Title</label>
              <input
                value={settingsDraft.siteName}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, siteName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Hero Tagline</label>
              <input
                value={settingsDraft.tagline}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Support Email</label>
              <input
                value={settingsDraft.supportEmail}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">WhatsApp Number</label>
              <input
                value={settingsDraft.whatsappNumber || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent font-mono-num"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Dhankawadi Phone</label>
              <input
                value={settingsDraft.dhankawadiPhone || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, dhankawadiPhone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent font-mono-num"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Nahre Phone</label>
              <input
                value={settingsDraft.nahrePhone || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, nahrePhone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent font-mono-num"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Dhankawadi Address</label>
              <input
                value={settingsDraft.dhankawadiAddress || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, dhankawadiAddress: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Nahre Address</label>
              <input
                value={settingsDraft.nahreAddress || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, nahreAddress: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">About Us Story</label>
              <textarea
                rows={3}
                value={settingsDraft.aboutStory || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, aboutStory: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Cancellation Policy</label>
              <textarea
                rows={2}
                value={settingsDraft.cancellationPolicy || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, cancellationPolicy: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-lg bg-[#B88E41] text-white text-xs font-semibold"
          >
            Save Website Settings
          </button>
        </form>
      )}

      {/* Activity Logs */}
      {tab === 'logs' && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 space-y-3">
          <h2 className="font-display text-2xl font-semibold">Staff &amp; Admin Activity Logs</h2>
          <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
            {activityLogs.map((log) => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-semibold">{log.action}</span>{' '}
                  <span className="text-stone-500">
                    by {log.actorName} ({log.actorRole}
                    {log.staffId ? ` · ${log.staffId}` : ''})
                  </span>
                  {log.details && <p className="text-stone-600 dark:text-stone-400">{log.details}</p>}
                </div>
                <span className="font-mono-num text-stone-400 shrink-0">
                  {new Date(log.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
            {activityLogs.length === 0 && (
              <p className="py-6 text-stone-500">No audit activity logged yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Edit Booking Modal */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveBookingEdit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191714] border border-stone-200 dark:border-stone-800 p-6 space-y-3"
          >
            <h3 className="font-display text-2xl font-semibold">Edit Booking {editingBooking.bookingCode}</h3>
            <input
              value={editingBooking.customerName}
              onChange={(e) => setEditingBooking({ ...editingBooking, customerName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
            />
            <input
              value={editingBooking.roomNumber}
              onChange={(e) => setEditingBooking({ ...editingBooking, roomNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
            />
            <select
              value={editingBooking.bookingStatus}
              onChange={(e) =>
                setEditingBooking({ ...editingBooking, bookingStatus: e.target.value as BookingStatus })
              }
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-xs"
            >
              {(['Pending', 'Confirmed', 'Checked In', 'Checked Out', 'Cancelled', 'Completed'] as BookingStatus[]).map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ),
              )}
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="px-4 py-2 rounded-lg border text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#B88E41] text-white text-xs font-semibold">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCustomerEdit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191714] border border-stone-200 dark:border-stone-800 p-6 space-y-3"
          >
            <h3 className="font-display text-2xl font-semibold">Edit Customer</h3>
            <input
              value={editingCustomer.fullName}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
              placeholder="Full Name"
            />
            <input
              value={editingCustomer.mobile}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, mobile: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
              placeholder="Mobile"
            />
            <input
              value={editingCustomer.aadhaar || ''}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, aadhaar: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
              placeholder="Aadhaar"
            />
            <input
              value={editingCustomer.address || ''}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, address: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
              placeholder="Address"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="px-4 py-2 rounded-lg border text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#B88E41] text-white text-xs font-semibold">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Verify Payment Modal */}
      {editingPayment && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePaymentEdit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191714] border border-stone-200 dark:border-stone-800 p-6 space-y-3"
          >
            <h3 className="font-display text-2xl font-semibold">
              Verify Payment ({editingPayment.bookingCode})
            </h3>
            <div>
              <label className="block text-xs mb-1">Paid Amount (₹)</label>
              <input
                type="number"
                value={editingPayment.paidAmount}
                onChange={(e) => setEditingPayment({ ...editingPayment, paidAmount: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs mb-1">Method</label>
              <select
                value={editingPayment.method}
                onChange={(e) =>
                  setEditingPayment({ ...editingPayment, method: e.target.value as PaymentMethod })
                }
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-xs"
              >
                {(['Online', 'UPI', 'Cash', 'OYO', 'Other'] as PaymentMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1">Status</label>
              <select
                value={editingPayment.status}
                onChange={(e) =>
                  setEditingPayment({ ...editingPayment, status: e.target.value as PaymentStatus })
                }
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-xs"
              >
                {(['Pending', 'Partially Paid', 'Paid', 'Failed', 'Refunded'] as PaymentStatus[]).map(
                  (st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1">Transaction ID</label>
              <input
                value={editingPayment.transactionId || ''}
                onChange={(e) => setEditingPayment({ ...editingPayment, transactionId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-xs font-mono-num"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPayment(null)}
                className="px-4 py-2 rounded-lg border text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#B88E41] text-white text-xs font-semibold">
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
