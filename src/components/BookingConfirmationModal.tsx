import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Mail, MessageCircle, X } from 'lucide-react';
import { Booking } from '../types/lodge';
import { useLodge } from '../context/LodgeContext';
import { downloadBookingReceiptPdf, generateBookingQrDataUrl } from '../utils/pdfExport';

interface Props {
  booking: Booking | null;
  onClose: () => void;
}

export function BookingConfirmationModal({ booking, onClose }: Props) {
  const { settings } = useLodge();
  const [qrUrl, setQrUrl] = useState<string>('');

  useEffect(() => {
    if (!booking) return;
    void generateBookingQrDataUrl(booking).then(setQrUrl);
  }, [booking]);

  if (!booking) return null;

  const whatsappText = encodeURIComponent(
    `Blossom Inn Lodge Confirmation\nBooking ID: ${booking.bookingCode}\nBranch: ${
      booking.branchId === 'dhankawadi' ? 'Dhankawadi' : 'Nahre'
    }\nRoom: ${booking.roomNumber}\nCheck-In: ${booking.checkInDate} ${booking.checkInTime}\nCheck-Out: ${
      booking.checkOutDate
    } ${booking.checkOutTime}\nTotal: ₹${booking.totalAmount}\nStatus: ${booking.bookingStatus}`,
  );
  const waNumber =
    booking.branchId === 'dhankawadi'
      ? settings.whatsappNumber || '918669948999'
      : '918669948994';

  const mailtoHref = `mailto:${encodeURIComponent(
    booking.customerEmail || settings.supportEmail,
  )}?subject=${encodeURIComponent(
    `Booking Confirmation ${booking.bookingCode} - Blossom Inn Lodge`,
  )}&body=${whatsappText}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Booking Confirmation"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1B1916] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-[#141210] text-white px-6 py-5 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-[#D4AF37] font-medium">Booking Confirmed</p>
              <h3 className="font-display text-2xl font-semibold">{booking.bookingCode}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation"
            className="p-1.5 rounded-lg text-stone-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-5 items-center">
            {qrUrl && (
              <img
                src={qrUrl}
                alt={`QR code for ${booking.bookingCode}`}
                className="w-32 h-32 rounded-xl border border-stone-200 dark:border-stone-700 p-1 bg-white shrink-0"
              />
            )}
            <div className="space-y-1.5 text-sm w-full">
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Guest</span>
                <span className="font-medium text-stone-900 dark:text-stone-100">
                  {booking.customerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Branch</span>
                <span className="font-medium capitalize">{booking.branchId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Room</span>
                <span className="font-mono-num font-semibold">
                  {booking.roomNumber} ({booking.bookingType})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Check-In</span>
                <span className="font-mono-num">
                  {booking.checkInDate} · {booking.checkInTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Check-Out</span>
                <span className="font-mono-num">
                  {booking.checkOutDate} · {booking.checkOutTime}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
                <span className="text-stone-500 dark:text-stone-400">Amount / Status</span>
                <span className="font-mono-num font-semibold text-[#9A722C] dark:text-[#D4AF37]">
                  ₹{booking.totalAmount.toLocaleString('en-IN')} · {booking.paymentStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => void downloadBookingReceiptPdf(booking)}
              className="py-2.5 px-3 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90"
            >
              <Download className="w-4 h-4" />
              PDF Receipt
            </button>
            <a
              href={`https://wa.me/${waNumber}?text=${whatsappText}`}
              target="_blank"
              rel="noreferrer"
              className="py-2.5 px-3 rounded-lg border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-stone-50 dark:hover:bg-stone-800"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              WhatsApp
            </a>
            <a
              href={mailtoHref}
              className="py-2.5 px-3 rounded-lg border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-stone-50 dark:hover:bg-stone-800"
            >
              <Mail className="w-4 h-4 text-[#B88E41]" />
              Email Copy
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
