import React, { useCallback, useEffect, useState } from 'react';
import { Download, QrCode, Star, XCircle } from 'lucide-react';
import { useLodge } from '../../context/LodgeContext';
import { Booking } from '../../types/lodge';
import {
  cancelCustomerBooking,
  fetchCustomerBookings,
  submitCustomerFeedback,
} from '../../services/lodgeService';
import { downloadBookingReceiptPdf } from '../../utils/pdfExport';
import { BookingConfirmationModal } from '../../components/BookingConfirmationModal';

export function MyBookingsPage() {
  const { firebaseUser, navigate, refreshCatalog } = useLodge();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeQrBooking, setActiveQrBooking] = useState<Booking | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState('');

  const loadBookings = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const list = await fetchCustomerBookings(firebaseUser.uid);
      setBookings(list);
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  if (!firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Sign in to view your bookings</h1>
        <button
          type="button"
          onClick={() => navigate('customer-login')}
          className="px-5 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold"
        >
          Customer Login
        </button>
      </div>
    );
  }

  const handleCancel = async (b: Booking) => {
    await cancelCustomerBooking(b.id);
    setNotice(`Booking ${b.bookingCode} cancelled.`);
    await Promise.all([loadBookings(), refreshCatalog()]);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget || !comment.trim()) return;
    await submitCustomerFeedback({
      branchId: reviewTarget.branchId,
      bookingId: reviewTarget.id,
      customerName: reviewTarget.customerName,
      rating,
      comment,
    });
    setReviewTarget(null);
    setComment('');
    setNotice('Thank you for sharing your review!');
    await refreshCatalog();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
            Private Reservation History
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">My Bookings</h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('booking')}
          className="px-5 py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold self-start sm:self-auto"
        >
          New Booking
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((k) => (
            <div key={k} className="h-28 rounded-xl bg-stone-200/60 dark:bg-stone-800/50 animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-12 text-center space-y-4">
          <p className="text-sm text-stone-500">You have no room reservations yet.</p>
          <button
            type="button"
            onClick={() => navigate('booking')}
            className="px-5 py-2.5 rounded-lg bg-[#B88E41] text-white text-xs font-semibold"
          >
            Book Your First Stay
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const canCancel = b.bookingStatus === 'Pending' || b.bookingStatus === 'Confirmed';
            return (
              <div
                key={b.id}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                    <span className="font-mono-num font-semibold text-stone-900 dark:text-stone-100">
                      {b.bookingCode}
                    </span>
                    <span>·</span>
                    <span className="capitalize">{b.branchId}</span>
                    <span>·</span>
                    <span className="font-mono-num">Room {b.roomNumber}</span>
                    <span>·</span>
                    <span>{b.bookingType}</span>
                  </div>
                  <p className="text-sm font-medium text-stone-800 dark:text-stone-200 font-mono-num">
                    {b.checkInDate} {b.checkInTime} → {b.checkOutDate} {b.checkOutTime}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400 font-mono-num">
                    Total ₹{b.totalAmount.toLocaleString('en-IN')} · Paid ₹
                    {b.advanceAmount.toLocaleString('en-IN')} · Payment: {b.paymentStatus} · Status:{' '}
                    <span className="font-semibold text-stone-900 dark:text-stone-100">
                      {b.bookingStatus}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveQrBooking(b)}
                    className="px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium flex items-center gap-1.5"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    QR Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadBookingReceiptPdf(b)}
                    className="px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewTarget(b)}
                    className="px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium flex items-center gap-1.5"
                  >
                    <Star className="w-3.5 h-3.5 text-[#B88E41]" />
                    Rate Stay
                  </button>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => void handleCancel(b)}
                      className="px-3 py-2 rounded-lg border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-medium flex items-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <BookingConfirmationModal booking={activeQrBooking} onClose={() => setActiveQrBooking(null)} />

      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191714] border border-stone-200 dark:border-stone-800 p-6 space-y-4"
          >
            <h3 className="font-display text-2xl font-semibold">
              Rate Your Stay ({reviewTarget.bookingCode})
            </h3>
            <div>
              <label className="block text-xs font-medium mb-1">Rating (1 to 5)</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Stars
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Feedback</label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                placeholder="Share how your room and hospitality were..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#B88E41] text-white text-xs font-semibold"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
