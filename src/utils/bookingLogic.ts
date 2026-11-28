import {
  AvailabilityLock,
  BookingType,
  BranchId,
  PgRoom,
  PricingConfig,
  Room,
  RoomStatus,
} from '../types/lodge';

export function hasTimeOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && endA > startB;
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function toTimestamp(dateStr: string, timeStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) {
    return NaN;
  }
  return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
}

export function computeFullDaySchedule(checkInDate: string, checkOutDate?: string): {
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  startTimestamp: number;
  endTimestamp: number;
  nights: number;
} {
  const effectiveOutDate =
    checkOutDate && checkOutDate > checkInDate ? checkOutDate : addDaysToDateStr(checkInDate, 1);
  const startTimestamp = toTimestamp(checkInDate, '12:00');
  const endTimestamp = toTimestamp(effectiveOutDate, '11:00');
  const nights = Math.max(
    1,
    Math.round((toTimestamp(effectiveOutDate, '12:00') - startTimestamp) / (1000 * 60 * 60 * 24)),
  );
  return {
    checkInDate,
    checkInTime: '12:00',
    checkOutDate: effectiveOutDate,
    checkOutTime: '11:00',
    startTimestamp,
    endTimestamp,
    nights,
  };
}

export function computeThreeHourSchedule(checkInDate: string, checkInTime: string): {
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  startTimestamp: number;
  endTimestamp: number;
} {
  const startTimestamp = toTimestamp(checkInDate, checkInTime);
  const endTimestamp = startTimestamp + 3 * 60 * 60 * 1000;
  const endDt = new Date(endTimestamp);
  const y = endDt.getFullYear();
  const m = String(endDt.getMonth() + 1).padStart(2, '0');
  const d = String(endDt.getDate()).padStart(2, '0');
  const hh = String(endDt.getHours()).padStart(2, '0');
  const mm = String(endDt.getMinutes()).padStart(2, '0');
  return {
    checkInDate,
    checkInTime,
    checkOutDate: `${y}-${m}-${d}`,
    checkOutTime: `${hh}:${mm}`,
    startTimestamp,
    endTimestamp,
  };
}

export interface PriceCalculationInput {
  bookingType: BookingType;
  pricing: PricingConfig;
  nights?: number;
  roomsCount?: number;
  extraBeds?: number;
  pgBedNumbers?: number[];
  roomPriceOverride?: number;
  threeHourPriceOverride?: number;
}

export function calculateBookingPrice(input: PriceCalculationInput): {
  baseAmount: number;
  extraBedAmount: number;
  totalAmount: number;
} {
  const nights = Math.max(1, input.nights ?? 1);
  const roomsCount = Math.max(1, input.roomsCount ?? 1);
  const extraBeds = Math.max(0, input.extraBeds ?? 0);

  if (input.bookingType === '3-Hour') {
    const rate = input.threeHourPriceOverride ?? input.pricing.threeHourRate;
    const baseAmount = rate * roomsCount;
    const extraBedAmount = extraBeds * input.pricing.extraBedRate;
    return {
      baseAmount,
      extraBedAmount,
      totalAmount: baseAmount + extraBedAmount,
    };
  }

  if (input.bookingType === 'PG') {
    const selectedBeds = input.pgBedNumbers ?? [];
    const standardBedsSelected = selectedBeds.filter((b) => b >= 1 && b <= 3).length;
    const extraBedsSelected = selectedBeds.filter((b) => b > 3).length + extraBeds;
    const bedRate = input.pricing.pgBedRate ?? 350;
    const pgExtraRate = input.pricing.pgExtraBedRate ?? input.pricing.extraBedRate;
    const pgRoomRate = input.pricing.pgRoomRate ?? 900;

    if (standardBedsSelected === 0 && extraBedsSelected === 0) {
      const baseAmount = pgRoomRate * nights;
      return { baseAmount, extraBedAmount: 0, totalAmount: baseAmount };
    }
    const baseAmount = standardBedsSelected * bedRate * nights;
    const extraBedAmount = extraBedsSelected * pgExtraRate * nights;
    return {
      baseAmount,
      extraBedAmount,
      totalAmount: baseAmount + extraBedAmount,
    };
  }

  // Full-Day
  const rate = input.roomPriceOverride ?? input.pricing.fullDayRate;
  const baseAmount = rate * nights * roomsCount;
  const extraBedAmount = extraBeds * input.pricing.extraBedRate * nights;
  return {
    baseAmount,
    extraBedAmount,
    totalAmount: baseAmount + extraBedAmount,
  };
}

export function isRoomAvailableForWindow(
  room: Pick<Room, 'id' | 'status'>,
  startTimestamp: number,
  endTimestamp: number,
  locks: AvailabilityLock[],
): { available: boolean; reason?: string } {
  if (room.status === 'Maintenance' || room.status === 'Cleaning') {
    return { available: false, reason: `Room is currently in ${room.status}` };
  }
  const conflict = locks.find(
    (lock) =>
      lock.active &&
      lock.roomId === room.id &&
      hasTimeOverlap(startTimestamp, endTimestamp, lock.startTimestamp, lock.endTimestamp),
  );
  if (conflict) {
    return { available: false, reason: 'Room already reserved for the selected time window' };
  }
  return { available: true };
}

export function getAvailablePgBedsForWindow(
  pgRoom: PgRoom,
  startTimestamp: number,
  endTimestamp: number,
  locks: AvailabilityLock[],
): {
  availableStandardBeds: number[];
  availableExtraBeds: number[];
  occupiedBeds: number[];
} {
  if (pgRoom.status === 'Maintenance' || pgRoom.status === 'Cleaning') {
    return { availableStandardBeds: [], availableExtraBeds: [], occupiedBeds: [1, 2, 3, 4, 5] };
  }

  const occupied = new Set<number>(pgRoom.occupiedBedNumbers ?? []);
  for (const lock of locks) {
    if (
      lock.active &&
      lock.roomId === pgRoom.id &&
      hasTimeOverlap(startTimestamp, endTimestamp, lock.startTimestamp, lock.endTimestamp)
    ) {
      for (const bedNum of lock.pgBedNumbers ?? []) {
        occupied.add(bedNum);
      }
    }
  }

  const standardBeds: number[] = [];
  for (let b = 1; b <= pgRoom.standardBeds; b++) {
    if (!occupied.has(b)) standardBeds.push(b);
  }

  const extraBeds: number[] = [];
  if (pgRoom.extraBedsEnabled) {
    for (let e = 1; e <= pgRoom.maxExtraBeds; e++) {
      const bedNum = pgRoom.standardBeds + e;
      if (!occupied.has(bedNum)) extraBeds.push(bedNum);
    }
  }

  return {
    availableStandardBeds: standardBeds,
    availableExtraBeds: extraBeds,
    occupiedBeds: Array.from(occupied).sort((a, b) => a - b),
  };
}

export function deriveLiveRoomStatus(
  room: Room,
  locks: AvailabilityLock[],
  nowMs: number = Date.now(),
): RoomStatus {
  if (room.status === 'Cleaning' || room.status === 'Maintenance') {
    return room.status;
  }
  const activeNow = locks.some(
    (lock) =>
      lock.active &&
      lock.roomId === room.id &&
      lock.startTimestamp <= nowMs &&
      lock.endTimestamp >= nowMs,
  );
  if (activeNow) return 'Occupied';

  const reservedUpcoming = locks.some(
    (lock) => lock.active && lock.roomId === room.id && lock.startTimestamp > nowMs,
  );
  if (reservedUpcoming) return 'Reserved';

  return room.status === 'Occupied' || room.status === 'Reserved' ? 'Available' : room.status;
}

export function formatShortCustomerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Guest';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function generateBookingCode(branchId: BranchId): string {
  const prefix = branchId === 'dhankawadi' ? 'BIL-DK' : 'BIL-NH';
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const timePart = String(Date.now()).slice(-4);
  return `${prefix}-${timePart}${rand}`;
}

export function validateBookingPayload(input: {
  customerName: string;
  customerMobile: string;
  customerEmail?: string;
  customerAadhaar?: string;
  startTimestamp: number;
  endTimestamp: number;
  totalAmount: number;
}): { valid: boolean; error?: string } {
  if (!input.customerName || input.customerName.trim().length < 2) {
    return { valid: false, error: 'Customer full name is required (min 2 characters).' };
  }
  const digits = input.customerMobile.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) {
    return { valid: false, error: 'Please enter a valid 10-digit mobile number.' };
  }
  if (input.customerEmail && input.customerEmail.trim().length > 0) {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.customerEmail.trim());
    if (!emailOk) return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (input.customerAadhaar && input.customerAadhaar.trim().length > 0) {
    const aadhaarDigits = input.customerAadhaar.replace(/\D/g, '');
    if (aadhaarDigits.length !== 12) {
      return { valid: false, error: 'Aadhaar number must be exactly 12 digits.' };
    }
  }
  if (!Number.isFinite(input.startTimestamp) || !Number.isFinite(input.endTimestamp)) {
    return { valid: false, error: 'Invalid check-in or check-out date/time.' };
  }
  if (input.endTimestamp <= input.startTimestamp) {
    return { valid: false, error: 'Check-out date and time must be after check-in.' };
  }
  if (input.totalAmount < 0) {
    return { valid: false, error: 'Booking amount cannot be negative.' };
  }
  return { valid: true };
}
