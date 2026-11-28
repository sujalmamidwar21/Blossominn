import test from 'node:test';
import assert from 'node:assert/strict';
import netlifyHandler from '../../netlify/functions/api.ts';
import { normalizeApiPath } from './apiCore.ts';

test('normalizeApiPath strips Netlify function and /api prefixes cleanly', () => {
  assert.equal(normalizeApiPath('/.netlify/functions/api/health'), '/health');
  assert.equal(normalizeApiPath('/api/bookings/calculate?foo=1'), '/bookings/calculate');
  assert.equal(normalizeApiPath('/payments/razorpay/verify/'), '/payments/razorpay/verify');
});

test('Netlify function serves GET /api/health', async () => {
  const res = await netlifyHandler(new Request('https://blossom.netlify.app/.netlify/functions/api/health'));
  assert.equal(res.status, 200);
  const data = (await res.json()) as { ok: boolean; service: string };
  assert.equal(data.ok, true);
  assert.equal(data.service, 'Blossom Inn Lodge API');
});

test('Netlify function validates and prices POST /api/bookings/calculate', async () => {
  const res = await netlifyHandler(
    new Request('https://blossom.netlify.app/api/bookings/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        branchId: 'dhankawadi',
        bookingType: 'Full-Day',
        checkInDate: '2026-12-05',
        roomsCount: 1,
        extraBeds: 1,
        customerName: 'Pranav Deshmukh',
        customerMobile: '9876543210',
      }),
    }),
  );
  assert.equal(res.status, 200);
  const data = (await res.json()) as { totalAmount: number; baseAmount: number; extraBedAmount: number };
  assert.equal(data.baseAmount, 1200);
  assert.equal(data.extraBedAmount, 300);
  assert.equal(data.totalAmount, 1500);
});

test('Netlify function creates and verifies signed Razorpay test order', async () => {
  const createRes = await netlifyHandler(
    new Request('https://blossom.netlify.app/.netlify/functions/api/payments/razorpay/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 1200, bookingCode: 'BIL-DK-99001' }),
    }),
  );
  assert.equal(createRes.status, 200);
  const order = (await createRes.json()) as { orderId: string; orderToken: string; amountPaise: number };
  assert.equal(order.amountPaise, 120000);
  assert.ok(order.orderId.startsWith('order_test_'));

  const verifyRes = await netlifyHandler(
    new Request('https://blossom.netlify.app/.netlify/functions/api/payments/razorpay/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.orderId,
        orderToken: order.orderToken,
        paymentId: 'pay_test_99001',
      }),
    }),
  );
  assert.equal(verifyRes.status, 200);
  const verified = (await verifyRes.json()) as { verified: boolean; transactionId: string };
  assert.equal(verified.verified, true);
  assert.equal(verified.transactionId, 'pay_test_99001');
});

test('Netlify function enforces Admin passcode setup, verification, and session check', async () => {
  const setupRes = await netlifyHandler(
    new Request('https://blossom.netlify.app/api/auth/admin-passcode-setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'BlossomAdmin2026' }),
    }),
  );
  assert.equal(setupRes.status, 200);
  const setupData = (await setupRes.json()) as { ok: boolean; token: string };
  assert.equal(setupData.ok, true);
  assert.ok(setupData.token.includes('.'));

  const badRes = await netlifyHandler(
    new Request('https://blossom.netlify.app/api/auth/admin-passcode-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'WrongPass123' }),
    }),
  );
  assert.equal(badRes.status, 401);

  const sessionRes = await netlifyHandler(
    new Request('https://blossom.netlify.app/api/auth/session-verify', {
      headers: { Authorization: `Bearer ${setupData.token}` },
    }),
  );
  assert.equal(sessionRes.status, 200);
  const sessionData = (await sessionRes.json()) as { valid: boolean; role: string };
  assert.equal(sessionData.valid, true);
  assert.equal(sessionData.role, 'admin');
});
