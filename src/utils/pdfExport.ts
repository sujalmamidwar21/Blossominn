import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { Booking } from '../types/lodge';

export async function generateBookingQrDataUrl(booking: Booking): Promise<string> {
  const payload = JSON.stringify({
    bookingCode: booking.bookingCode,
    branch: booking.branchId,
    room: booking.roomNumber,
    guest: booking.customerName,
    checkIn: `${booking.checkInDate} ${booking.checkInTime}`,
    status: booking.bookingStatus,
  });
  return QRCode.toDataURL(payload, {
    width: 240,
    margin: 1,
    color: {
      dark: '#141210',
      light: '#FFFFFF',
    },
  });
}

export async function downloadBookingReceiptPdf(booking: Booking): Promise<void> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const qrUrl = await generateBookingQrDataUrl(booking);

  doc.setFillColor(20, 18, 16);
  doc.rect(0, 0, 595, 96, 'F');

  doc.setTextColor(212, 175, 55);
  doc.setFontSize(22);
  doc.text('BLOSSOM INN LODGE', 42, 46);
  doc.setTextColor(245, 240, 230);
  doc.setFontSize(10);
  doc.text('Comfort, Privacy and Hospitality  |  Pune, Maharashtra', 42, 66);

  doc.setTextColor(20, 18, 16);
  doc.setFontSize(15);
  doc.text(`Booking Confirmation: ${booking.bookingCode}`, 42, 136);

  doc.setFontSize(10);
  doc.setTextColor(90, 85, 78);
  doc.text(`Issued on ${new Date(booking.createdAt).toLocaleString('en-IN')}`, 42, 154);

  doc.addImage(qrUrl, 'PNG', 435, 118, 110, 110);

  const rows: Array<[string, string]> = [
    ['Branch', booking.branchId === 'dhankawadi' ? 'Dhankawadi (Balaji Nagar)' : 'Nahre (Zeal Chowk)'],
    ['Guest Name', booking.customerName],
    ['Mobile Number', booking.customerMobile],
    ['Email', booking.customerEmail || 'N/A'],
    ['Room / Suite', `${booking.roomNumber}${booking.pgBedNumbers?.length ? ` (Beds: ${booking.pgBedNumbers.join(', ')})` : ''}`],
    ['Booking Type', booking.bookingType],
    ['Check-In', `${booking.checkInDate} at ${booking.checkInTime}`],
    ['Check-Out', `${booking.checkOutDate} at ${booking.checkOutTime}`],
    ['Guests / Extra Beds', `${booking.guestsCount ?? 1} Guest(s), ${booking.extraBeds ?? 0} Extra Bed(s)`],
    ['Booking Status', booking.bookingStatus],
    ['Payment Method', booking.paymentMethod],
    ['Payment Status', booking.paymentStatus],
    ['Transaction ID', booking.transactionId || 'Desk Settlement'],
    ['Total Amount', `INR ${booking.totalAmount.toLocaleString('en-IN')}`],
    ['Advance / Paid', `INR ${booking.advanceAmount.toLocaleString('en-IN')}`],
    ['Remaining Balance', `INR ${booking.remainingAmount.toLocaleString('en-IN')}`],
  ];

  let y = 210;
  rows.forEach(([label, value], index) => {
    if (index % 2 === 0) {
      doc.setFillColor(249, 246, 240);
      doc.rect(42, y - 14, 380, 22, 'F');
    }
    doc.setTextColor(100, 94, 86);
    doc.setFontSize(10);
    doc.text(label, 50, y);
    doc.setTextColor(20, 18, 16);
    doc.text(String(value).slice(0, 52), 185, y);
    y += 24;
  });

  doc.setFontSize(9);
  doc.setTextColor(120, 114, 105);
  doc.text(
    'Please carry a valid government photo ID at check-in. Thank you for choosing Blossom Inn Lodge.',
    42,
    y + 28,
  );

  doc.save(`${booking.bookingCode}_Receipt.pdf`);
}

export function downloadDailyReportPdf(bookings: Booking[], title: string): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  doc.setFillColor(20, 18, 16);
  doc.rect(0, 0, 595, 74, 'F');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(18);
  doc.text('BLOSSOM INN LODGE — OPERATIONS REPORT', 40, 38);
  doc.setTextColor(240, 235, 225);
  doc.setFontSize(10);
  doc.text(`${title}  |  Generated ${new Date().toLocaleString('en-IN')}`, 40, 56);

  let y = 108;
  doc.setTextColor(20, 18, 16);
  doc.setFontSize(9);
  doc.text('Code', 40, y);
  doc.text('Guest', 135, y);
  doc.text('Branch / Room', 245, y);
  doc.text('Dates', 350, y);
  doc.text('Status', 445, y);
  doc.text('Amount', 515, y);
  y += 14;
  doc.line(40, y - 6, 555, y - 6);

  bookings.slice(0, 28).forEach((b) => {
    doc.text(b.bookingCode.slice(0, 14), 40, y);
    doc.text(b.customerName.slice(0, 18), 135, y);
    doc.text(`${b.branchId === 'dhankawadi' ? 'DK' : 'NH'} · ${b.roomNumber}`, 245, y);
    doc.text(`${b.checkInDate} → ${b.checkOutDate}`, 350, y);
    doc.text(b.bookingStatus, 445, y);
    doc.text(`₹${b.totalAmount}`, 515, y);
    y += 20;
  });

  doc.save(`BlossomInn_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportBookingsCsv(bookings: Booking[]): void {
  const headers = [
    'Booking ID',
    'Branch',
    'Room',
    'Booking Type',
    'Guest Name',
    'Mobile',
    'Check-In',
    'Check-Out',
    'Total Amount',
    'Paid Amount',
    'Remaining Amount',
    'Payment Method',
    'Payment Status',
    'Booking Status',
    'Entered By',
  ];
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.join(','),
    ...bookings.map((b) =>
      [
        b.bookingCode,
        b.branchId,
        b.roomNumber,
        b.bookingType,
        b.customerName,
        b.customerMobile,
        `${b.checkInDate} ${b.checkInTime}`,
        `${b.checkOutDate} ${b.checkOutTime}`,
        b.totalAmount,
        b.advanceAmount,
        b.remainingAmount,
        b.paymentMethod,
        b.paymentStatus,
        b.bookingStatus,
        b.enteredByStaffId ? `${b.enteredByStaffName} (${b.enteredByStaffId})` : b.enteredByRole,
      ]
        .map(escape)
        .join(','),
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BlossomInn_Bookings_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
