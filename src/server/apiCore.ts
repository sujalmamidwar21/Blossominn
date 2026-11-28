import crypto from 'node:crypto';
import {
  calculateBookingPrice,
  computeFullDaySchedule,
  computeThreeHourSchedule,
  validateBookingPayload,
} from '../utils/bookingLogic.ts';
import { SEED_PRICING } from '../data/seedCatalog.ts';

export interface ApiRequest {
  method: string;
  path: string;
  body?: unknown;
  authorization?: string;
}

export interface ApiResponse {
  status: number;
  body: Record<string, unknown>;
}

interface AdminPasscodeRecord {
  salt: string;
  hash: string;
}

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
let claimedAdminPasscode: AdminPasscodeRecord | null = null;

function getSigningSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  const envSeed = process.env.ADMIN_PASSCODE || process.env.RAZORPAY_KEY_SECRET;
  if (envSeed && envSeed.length > 0) {
    return crypto
      .createHmac('sha256', envSeed)
      .update('blossom-inn-lodge-session-v1')
      .digest('hex');
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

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
    .createHmac('sha256', getSigningSecret())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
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

export function normalizeApiPath(rawPath: string): string {
  let clean = rawPath.split('?')[0] || '/';
  clean = clean.replace(/^\/\.netlify\/functions\/api/, '');
  clean = clean.replace(/^\/api/, '');
  if (!clean.startsWith('/')) clean = `/${clean}`;
  if (clean.length > 1 && clean.endsWith('/')) clean = clean.slice(0, -1);
  return clean;
}

export async function handleApiRequest(req: ApiRequest): Promise<ApiResponse> {
  const method = req.method.toUpperCase();
  const routePath = normalizeApiPath(req.path);
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;

  if (method === 'GET' && routePath === '/health') {
    const hasRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    return {
      status: 200,
      body: {
        ok: true,
        service: 'Blossom Inn Lodge API',
        runtime: process.env.NETLIFY ? 'netlify_functions' : 'express',
        razorpayMode: hasRazorpay ? 'razorpay_test' : 'test_simulation',
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
      },
    };
  }

  if (method === 'POST' && routePath === '/bookings/calculate') {
    const branchId =
      body.branchId === 'dhankawadi' || body.branchId === 'nahre' ? body.branchId : null;
    const bookingType =
      body.bookingType === '3-Hour' || body.bookingType === 'Full-Day' || body.bookingType === 'PG'
        ? body.bookingType
        : null;

    if (!branchId || !bookingType) {
      return { status: 400, body: { error: 'Valid branchId and bookingType are required.' } };
    }

    const checkInDate = typeof body.checkInDate === 'string' ? body.checkInDate : '';
    const checkInTime = typeof body.checkInTime === 'string' ? body.checkInTime : '12:00';
    const checkOutDate = typeof body.checkOutDate === 'string' ? body.checkOutDate : undefined;

    const pricing =
      (body.pricing && typeof body.pricing === 'object'
        ? (body.pricing as (typeof SEED_PRICING)[0])
        : null) || SEED_PRICING.find((p) => p.branchId === branchId)!;

    let schedule;
    let nights = 1;
    if (bookingType === '3-Hour') {
      schedule = computeThreeHourSchedule(checkInDate, checkInTime);
    } else {
      const full = computeFullDaySchedule(checkInDate, checkOutDate);
      schedule = full;
      nights = full.nights;
    }

    const roomsCount =
      typeof body.roomsCount === 'number' ? Math.max(1, Math.min(10, body.roomsCount)) : 1;
    const extraBeds =
      typeof body.extraBeds === 'number' ? Math.max(0, Math.min(5, body.extraBeds)) : 0;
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
      return { status: 400, body: { error: validation.error || 'Invalid booking details.' } };
    }

    return {
      status: 200,
      body: {
        schedule,
        nights,
        ...price,
      },
    };
  }

  if (method === 'POST' && routePath === '/payments/razorpay/create-order') {
    const amountInRupees = typeof body.amount === 'number' ? body.amount : 0;
    const bookingCode = typeof body.bookingCode === 'string' ? body.bookingCode : 'BIL-ORDER';

    if (!Number.isFinite(amountInRupees) || amountInRupees <= 0 || amountInRupees > 500000) {
      return { status: 400, body: { error: 'Invalid payment amount.' } };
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
          return {
            status: 502,
            body: { error: 'Razorpay order creation failed.', details: data },
          };
        }
        return {
          status: 200,
          body: {
            mode: 'razorpay_test',
            keyId,
            orderId: data.id,
            amountPaise,
            currency: 'INR',
          },
        };
      } catch (err) {
        return {
          status: 500,
          body: { error: err instanceof Error ? err.message : 'Razorpay error' },
        };
      }
    }

    const orderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
    const orderToken = signToken({
      orderId,
      amountPaise,
      bookingCode,
      exp: Date.now() + 30 * 60 * 1000,
    });

    return {
      status: 200,
      body: {
        mode: 'test_simulation',
        keyId: 'rzp_test_blossom_inn',
        orderId,
        orderToken,
        amountPaise,
        currency: 'INR',
      },
    };
  }

  if (method === 'POST' && routePath === '/payments/razorpay/verify') {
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
        return { status: 400, body: { verified: false, error: 'Invalid Razorpay signature.' } };
      }
      return {
        status: 200,
        body: { verified: true, transactionId: paymentId, paymentStatus: 'Paid' },
      };
    }

    const decoded = orderToken ? verifyToken(orderToken) : null;
    if (!decoded || decoded.orderId !== orderId) {
      return {
        status: 400,
        body: { verified: false, error: 'Invalid or expired test payment order.' },
      };
    }

    const verifiedTxId = paymentId || `pay_test_${crypto.randomBytes(6).toString('hex')}`;
    return {
      status: 200,
      body: {
        verified: true,
        transactionId: verifiedTxId,
        paymentStatus: 'Paid',
        verifiedAt: new Date().toISOString(),
      },
    };
  }

  if (method === 'GET' && routePath === '/auth/admin-passcode-status') {
    const hasEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0);
    return {
      status: 200,
      body: {
        configured: hasEnv || Boolean(claimedAdminPasscode),
        source: hasEnv ? 'env' : claimedAdminPasscode ? 'claimed' : 'none',
      },
    };
  }

  if (method === 'POST' && routePath === '/auth/admin-passcode-setup') {
    const hasEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0);
    if (hasEnv || claimedAdminPasscode) {
      return { status: 409, body: { error: 'Admin passcode is already configured.' } };
    }
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 6) {
      return { status: 400, body: { error: 'Admin passcode must be at least 6 characters.' } };
    }
    claimedAdminPasscode = hashSecret(passcode);
    const token = signToken({ role: 'admin', exp: Date.now() + 12 * 60 * 60 * 1000 });
    return { status: 200, body: { ok: true, token } };
  }

  if (method === 'POST' && routePath === '/auth/admin-passcode-verify') {
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      return { status: 400, body: { error: 'Passcode is required.' } };
    }

    const envPasscode = process.env.ADMIN_PASSCODE;
    if (envPasscode && envPasscode.length > 0) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return { status: 401, body: { error: 'Incorrect admin passcode.' } };
      }
      const token = signToken({ role: 'admin', exp: Date.now() + 12 * 60 * 60 * 1000 });
      return { status: 200, body: { ok: true, token } };
    }

    if (!claimedAdminPasscode || !verifySecret(passcode, claimedAdminPasscode)) {
      return { status: 401, body: { error: 'Incorrect admin passcode.' } };
    }
    const token = signToken({ role: 'admin', exp: Date.now() + 12 * 60 * 60 * 1000 });
    return { status: 200, body: { ok: true, token } };
  }

  if (method === 'GET' && routePath === '/auth/session-verify') {
    const authHeader = req.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const decoded = token ? verifyToken(token) : null;
    if (!decoded) {
      return { status: 401, body: { valid: false } };
    }
    return { status: 200, body: { valid: true, role: decoded.role } };
  }

  return { status: 404, body: { error: `API route not found: ${method} ${routePath}` } };
}
