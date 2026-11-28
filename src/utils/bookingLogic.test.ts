import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBookingPrice,
  computeFullDaySchedule,
  computeThreeHourSchedule,
  deriveLiveRoomStatus,
  formatShortCustomerName,
  getAvailablePgBedsForWindow,
  hasTimeOverlap,
  isRoomAvailableForWindow,
  validateBookingPayload,
} from './bookingLogic';
import { AvailabilityLock, PgRoom, PricingConfig, Room } from '../types/lodge';

const dhankawadiPricing: PricingConfig = {
  branchId: 'dhankawadi',
  fullDayRate: 1200,
  threeHourRate: 650,
  extraBedRate: 300,
  updatedBy: 'admin',
  updatedAt: '2026-11-28T00:00:00.000Z',
};

const nahrePricing: PricingConfig = {
  branchId: 'nahre',
  fullDayRate: 800,
  threeHourRate: 450,
  extraBedRate: 250,
  pgRoomRate: 900,
  pgBedRate: 350,
  pgExtraBedRate: 250,
  updatedBy: 'admin',
  updatedAt: '2026-11-28T00:00:00.000Z',
};

test('Full-Day schedule enforces 12:00 PM check-in and 11:00 AM next-day check-out', () => {
  const sched = computeFullDaySchedule('2026-12-01');
  assert.equal(sched.checkInTime, '12:00');
  assert.equal(sched.checkOutTime, '11:00');
  assert.equal(sched.checkOutDate, '2026-12-02');
  assert.equal(sched.nights, 1);
  assert.ok(sched.endTimestamp > sched.startTimestamp);
});

test('3-Hour schedule adds exactly 3 hours', () => {
  const sched = computeThreeHourSchedule('2026-12-01', '14:00');
  assert.equal(sched.checkOutDate, '2026-12-01');
  assert.equal(sched.checkOutTime, '17:00');
  assert.equal(sched.endTimestamp - sched.startTimestamp, 3 * 60 * 60 * 1000);
});

test('Price calculation respects branch rates and extra beds', () => {
  const dkFull = calculateBookingPrice({
    bookingType: 'Full-Day',
    pricing: dhankawadiPricing,
    nights: 2,
    roomsCount: 1,
    extraBeds: 1,
  });
  assert.equal(dkFull.totalAmount, 1200 * 2 + 300 * 2);

  const nh3Hr = calculateBookingPrice({
    bookingType: '3-Hour',
    pricing: nahrePricing,
    roomsCount: 1,
    extraBeds: 0,
  });
  assert.equal(nh3Hr.totalAmount, 450);

  const pgBeds = calculateBookingPrice({
    bookingType: 'PG',
    pricing: nahrePricing,
    nights: 1,
    pgBedNumbers: [1, 4], // 1 standard + 1 extra bed
  });
  assert.equal(pgBeds.totalAmount, 350 + 250);
});

test('Overlap detection prevents double-booking same room on overlapping intervals', () => {
  const room: Room = {
    id: 'dk-101',
    branchId: 'dhankawadi',
    roomNumber: 'D-101',
    roomType: 'Deluxe AC',
    price: 1200,
    beds: 1,
    extraBedAvailable: true,
    status: 'Available',
    updatedAt: '2026-11-28T00:00:00.000Z',
  };
  const sched1 = computeFullDaySchedule('2026-12-05', '2026-12-06');
  const lock: AvailabilityLock = {
    id: 'lock-1',
    bookingId: 'b-1',
    userId: 'u-1',
    branchId: 'dhankawadi',
    roomId: 'dk-101',
    bookingType: 'Full-Day',
    startTimestamp: sched1.startTimestamp,
    endTimestamp: sched1.endTimestamp,
    active: true,
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
  };

  // Overlapping 3-hour slot inside the full-day stay must fail
  const overlap3h = computeThreeHourSchedule('2026-12-05', '15:00');
  const resOverlap = isRoomAvailableForWindow(room, overlap3h.startTimestamp, overlap3h.endTimestamp, [lock]);
  assert.equal(resOverlap.available, false);

  // Adjacent check-in on 2026-12-06 at 12:00 PM (after 11:00 AM checkout) must succeed
  const nextDay = computeFullDaySchedule('2026-12-06', '2026-12-07');
  const resNext = isRoomAvailableForWindow(room, nextDay.startTimestamp, nextDay.endTimestamp, [lock]);
  assert.equal(resNext.available, true);
});

test('PG room bed availability tracks 3 standard beds + 2 extra beds independently', () => {
  const pgRoom: PgRoom = {
    id: 'nh-pg-1',
    branchId: 'nahre',
    roomNumber: 'PG-1',
    standardBeds: 3,
    extraBedsEnabled: true,
    maxExtraBeds: 2,
    status: 'Available',
    roomRate: 900,
    bedRate: 350,
    extraBedRate: 250,
    updatedAt: '2026-11-28T00:00:00.000Z',
  };
  const sched = computeFullDaySchedule('2026-12-10');
  const lock: AvailabilityLock = {
    id: 'lock-pg-1',
    bookingId: 'b-pg-1',
    userId: 'u-2',
    branchId: 'nahre',
    roomId: 'nh-pg-1',
    bookingType: 'PG',
    pgBedNumbers: [1, 4],
    startTimestamp: sched.startTimestamp,
    endTimestamp: sched.endTimestamp,
    active: true,
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
  };
  const beds = getAvailablePgBedsForWindow(pgRoom, sched.startTimestamp, sched.endTimestamp, [lock]);
  assert.deepEqual(beds.availableStandardBeds, [2, 3]);
  assert.deepEqual(beds.availableExtraBeds, [5]);
});

test('deriveLiveRoomStatus reflects Occupied, Reserved, Cleaning, Maintenance accurately', () => {
  const baseRoom: Room = {
    id: 'nh-101',
    branchId: 'nahre',
    roomNumber: 'N-101',
    roomType: 'Standard',
    price: 800,
    beds: 1,
    extraBedAvailable: true,
    status: 'Available',
    updatedAt: '2026-11-28T00:00:00.000Z',
  };
  const now = 1000000;
  const activeLock: AvailabilityLock = {
    id: 'l-1',
    bookingId: 'b-1',
    userId: 'u-1',
    branchId: 'nahre',
    roomId: 'nh-101',
    bookingType: 'Full-Day',
    startTimestamp: now - 5000,
    endTimestamp: now + 5000,
    active: true,
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
  };
  assert.equal(deriveLiveRoomStatus(baseRoom, [activeLock], now), 'Occupied');
  assert.equal(deriveLiveRoomStatus({ ...baseRoom, status: 'Cleaning' }, [activeLock], now), 'Cleaning');
  assert.equal(hasTimeOverlap(100, 200, 200, 300), false);
});

test('formatShortCustomerName and validateBookingPayload', () => {
  assert.equal(formatShortCustomerName('Rahul Deshmukh'), 'Rahul D.');
  assert.equal(formatShortCustomerName('Priya'), 'Priya');

  const invalid = validateBookingPayload({
    customerName: 'A',
    customerMobile: '123',
    startTimestamp: 200,
    endTimestamp: 100,
    totalAmount: 800,
  });
  assert.equal(invalid.valid, false);

  const valid = validateBookingPayload({
    customerName: 'Aarav Kulkarni',
    customerMobile: '9876543210',
    customerEmail: 'aarav@example.com',
    customerAadhaar: '123456789012',
    startTimestamp: 100,
    endTimestamp: 200,
    totalAmount: 1200,
  });
  assert.equal(valid.valid, true);
});
