import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  calculateBookingPrice,
  computeFullDaySchedule,
  computeThreeHourSchedule,
  validateBookingPayload,
} from './src/utils/bookingLogic.ts';
import { SEED_PRICING } from './src/data/seedCatalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const RUNTIME_SIGNING_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface AdminPasscodeRecord {
  salt: string;
  hash: string;
}

let claimedAdminPasscode: AdminPasscodeRecord | null = null;

function hashSecret(secret: string, saltHex?: string): AdminPasscodeRecord {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifySecret(secret: string, record: AdminPasscodeRecord): boolean {
  const derived = crypto.scryptSync(secret, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function signToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_SIGNING_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SIGNING_SECRET)
    .update(body)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<
      string,
      unknown
    >;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const hasRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    res.json({
      ok: true,
      service: 'Blossom Inn Lodge API',
      razorpayMode: hasRazorpay ? 'razorpay_test' : 'test_simulation',
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
    });
  });

  // Authoritative server-side booking price & schedule validation
  app.post('/api/bookings/calculate', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const branchId = body.branchId === 'dhankawadi' || body.branchId === 'nahre' ? body.branchId : null;
    const bookingType =
      body.bookingType === '3-Hour' || body.bookingType === 'Full-Day' || body.bookingType === 'PG'
        ? body.bookingType
        : null;

    if (!branchId || !bookingType) {
      res.status(400).json({ error: 'Valid branchId and bookingType are required.' });
      return;
    }

    const checkInDate = typeof body.checkInDate === 'string' ? body.checkInDate : '';
    const checkInTime = typeof body.checkInTime === 'string' ? body.checkInTime : '12:00';
    const checkOutDate = typeof body.checkOutDate === 'string' ? body.checkOutDate : undefined;

    const pricing =
      (body.pricing && typeof body.pricing === 'object' ? (body.pricing as typeof SEED_PRICING[0]) : null) ||
      SEED_PRICING.find((p) => p.branchId === branchId)!;

    let schedule;
    let nights = 1;
    if (bookingType === '3-Hour') {
      schedule = computeThreeHourSchedule(checkInDate, checkInTime);
    } else {
      const full = computeFullDaySchedule(checkInDate, checkOutDate);
      schedule = full;
      nights = full.nights;
    }

    const roomsCount = typeof body.roomsCount === 'number' ? Math.max(1, Math.min(10, body.roomsCount)) : 1;
    const extraBeds = typeof body.extraBeds === 'number' ? Math.max(0, Math.min(5, body.extraBeds)) : 0;
    const pgBedNumbers = Array.isArray(body.pgBedNumbers)
      ? body.pgBedNumbers.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 5)
      : [];

    const price = calculateBookingPrice({
      bookingType,
      pricing,
      nights,
      roomsCount,
      extraBeds,
      pgBedNumbers,
    });

    const validation = validateBookingPayload({
      customerName: typeof body.customerName === 'string' ? body.customerName : '',
      customerMobile: typeof body.customerMobile === 'string' ? body.customerMobile : '',
      customerEmail: typeof body.customerEmail === 'string' ? body.customerEmail : '',
      customerAadhaar: typeof body.customerAadhaar === 'string' ? body.customerAadhaar : '',
      startTimestamp: schedule.startTimestamp,
      endTimestamp: schedule.endTimestamp,
      totalAmount: price.totalAmount,
    });

    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    res.json({
      schedule,
      nights,
      ...price,
    });
  });

  // Razorpay Test Mode Order Creation
  app.post('/api/payments/razorpay/create-order', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const amountInRupees = typeof body.amount === 'number' ? body.amount : 0;
    const bookingCode = typeof body.bookingCode === 'string' ? body.bookingCode : 'BIL-ORDER';

    if (!Number.isFinite(amountInRupees) || amountInRupees <= 0 || amountInRupees > 500000) {
      res.status(400).json({ error: 'Invalid payment amount.' });
      return;
    }

    const amountPaise = Math.round(amountInRupees * 100);
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keyId && keySecret) {
      try {
        const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: bookingCode.slice(0, 40),
            payment_capture: 1,
          }),
        });
        const data = (await rzpResp.json()) as Record<string, unknown>;
        if (!rzpResp.ok) {
          res.status(502).json({ error: 'Razorpay order creation failed.', details: data });
          return;
        }
        res.json({
          mode: 'razorpay_test',
          keyId,
          orderId: data.id,
          amountPaise,
          currency: 'INR',
        });
        return;
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Razorpay error' });
        return;
      }
    }

    // Deterministic Test-Mode Order Simulation when Razorpay keys are not in env
    const orderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
    const orderToken = signToken({
      orderId,
      amountPaise,
      bookingCode,
      exp: Date.now() + 30 * 60 * 1000,
    });

    res.json({
      mode: 'test_simulation',
      keyId: 'rzp_test_blossom_inn',
      orderId,
      orderToken,
      amountPaise,
      currency: 'INR',
    });
  });

  // Razorpay Test Mode Payment Verification
  app.post('/api/payments/razorpay/verify', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const orderId = typeof body.orderId === 'string' ? body.orderId : '';
    const paymentId = typeof body.paymentId === 'string' ? body.paymentId : '';
    const signature = typeof body.signature === 'string' ? body.signature : '';
    const orderToken = typeof body.orderToken === 'string' ? body.orderToken : '';

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (keySecret && signature) {
      const expected = crypto
        .createHmac('sha256', keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');
      const a = Buffer.from(signature);
      const b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(400).json({ verified: false, error: 'Invalid Razorpay signature.' });
        return;
      }
      res.json({ verified: true, transactionId: paymentId, paymentStatus: 'Paid' });
      return;
    }

    const decoded = orderToken ? verifyToken(orderToken) : null;
    if (!decoded || decoded.orderId !== orderId) {
      res.status(400).json({ verified: false, error: 'Invalid or expired test payment order.' });
      return;
    }

    const verifiedTxId = paymentId || `pay_test_${crypto.randomBytes(6).toString('hex')}`;
    res.json({
      verified: true,
      transactionId: verifiedTxId,
      paymentStatus: 'Paid',
      verifiedAt: new Date().toISOString(),
    });
  });

  // Admin Passcode Status / First-Run Claim / Verify
  app.get('/api/auth/admin-passcode-status', (_req, res) => {
    const hasEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0);
    res.json({
      configured: hasEnv || Boolean(claimedAdminPasscode),
      source: hasEnv ? 'env' : claimedAdminPasscode ? 'claimed' : 'none',
    });
  });

  app.post('/api/auth/admin-passcode-setup', (req, res) => {
    const hasEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0);
    if (hasEnv || claimedAdminPasscode) {
      res.status(409).json({ error: 'Admin passcode is already configured.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Admin passcode must be at least 6 characters.' });
      return;
    }
    claimedAdminPasscode = hashSecret(passcode);
    const token = signToken({ role: 'admin', exp: Date.now() + 12 * 60 * 60 * 1000 });
    res.json({ ok: true, token });
  });

  app.post('/api/auth/admin-passcode-verify', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE;
    if (envPasscode && envPasscode.length > 0) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Incorrect admin passcode.' });
        return;
      }
      const token = signToken({ role: 'admin', exp: Date.now() + 12 * 60 * 60 * 1000 });
      res.json({ ok: true, token });
      return;
    }

    if (!claimedAdminPasscode || !verifySecret(passcode, claimedAdminPasscode)) {
      res.status(401).json({ error: 'Incorrect admin passcode.' });
      return;
    }
    const token = signToken({ role: 'admin', exp: Date.now() + 12 * 60 * 60 * 1000 });
    res.json({ ok: true, token });
  });

  app.get('/api/auth/session-verify', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const decoded = token ? verifyToken(token) : null;
    if (!decoded) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true, role: decoded.role });
  });

  // Serve Vite in dev mode or static build in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Blossom Inn Lodge server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
