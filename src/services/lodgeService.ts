import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  getSecondaryAuth,
  handleFirestoreError,
  OperationType,
  storage,
} from '../firebase';
import {
  ActivityLog,
  AvailabilityLock,
  Booking,
  BookingStatus,
  BranchId,
  BranchInfo,
  CustomerRecord,
  FeedbackEntry,
  PaymentRecord,
  PaymentStatus,
  PgRoom,
  PriceHistoryEntry,
  PricingConfig,
  Room,
  SiteSettings,
  StaffMember,
  UserProfile,
  WebsiteImage,
} from '../types/lodge';
import {
  SEED_BRANCHES,
  SEED_FEEDBACK,
  SEED_IMAGES,
  SEED_PG_ROOMS,
  SEED_PRICING,
  SEED_ROOMS,
  SEED_SETTINGS,
} from '../data/seedCatalog';
import { generateBookingCode, hasTimeOverlap } from '../utils/bookingLogic';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// --- Public Catalog Fetchers (falls back cleanly to SEED if Firestore not seeded yet) ---

export async function fetchPublicCatalog(): Promise<{
  branches: BranchInfo[];
  rooms: Room[];
  pgRooms: PgRoom[];
  pricing: PricingConfig[];
  images: WebsiteImage[];
  settings: SiteSettings;
  locks: AvailabilityLock[];
  feedback: FeedbackEntry[];
  isSeededInFirestore: boolean;
}> {
  try {
    const [bSnap, rSnap, pgSnap, pSnap, imgSnap, setSnap, lockSnap, fbSnap] = await Promise.all([
      getDocs(collection(db, 'branches')),
      getDocs(collection(db, 'rooms')),
      getDocs(collection(db, 'pg_rooms')),
      getDocs(collection(db, 'pricing')),
      getDocs(collection(db, 'website_images')),
      getDocs(collection(db, 'settings')),
      getDocs(collection(db, 'availability_locks')),
      getDocs(collection(db, 'feedback')),
    ]);

    const isSeededInFirestore = !bSnap.empty && !rSnap.empty;

    return {
      branches: bSnap.empty ? SEED_BRANCHES : bSnap.docs.map((d) => d.data() as BranchInfo),
      rooms: rSnap.empty
        ? SEED_ROOMS
        : rSnap.docs
            .map((d) => d.data() as Room)
            .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })),
      pgRooms: pgSnap.empty
        ? SEED_PG_ROOMS
        : pgSnap.docs
            .map((d) => d.data() as PgRoom)
            .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })),
      pricing: pSnap.empty ? SEED_PRICING : pSnap.docs.map((d) => d.data() as PricingConfig),
      images: imgSnap.empty ? SEED_IMAGES : imgSnap.docs.map((d) => d.data() as WebsiteImage),
      settings: setSnap.empty ? SEED_SETTINGS : (setSnap.docs[0].data() as SiteSettings),
      locks: lockSnap.docs.map((d) => d.data() as AvailabilityLock),
      feedback: fbSnap.empty
        ? SEED_FEEDBACK
        : fbSnap.docs
            .map((d) => d.data() as FeedbackEntry)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      isSeededInFirestore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'public_catalog');
  }
}

export async function seedInitialFirestoreData(adminUid: string): Promise<void> {
  try {
    const existingBranches = await getDocs(collection(db, 'branches'));
    if (!existingBranches.empty) return;

    const batch = writeBatch(db);
    const now = new Date().toISOString();

    for (const branch of SEED_BRANCHES) {
      batch.set(doc(db, 'branches', branch.id), { ...branch, updatedAt: now });
    }
    for (const price of SEED_PRICING) {
      batch.set(doc(db, 'pricing', price.branchId), {
        ...price,
        updatedBy: adminUid,
        updatedAt: now,
      });
    }
    for (const room of SEED_ROOMS) {
      batch.set(doc(db, 'rooms', room.id), {
        ...room,
        createdBy: adminUid,
        updatedAt: now,
      });
    }
    for (const pg of SEED_PG_ROOMS) {
      batch.set(doc(db, 'pg_rooms', pg.id), { ...pg, updatedAt: now });
    }
    for (const img of SEED_IMAGES) {
      batch.set(doc(db, 'website_images', img.id), {
        ...img,
        createdBy: adminUid,
        createdAt: now,
      });
    }
    batch.set(doc(db, 'settings', 'main'), {
      ...SEED_SETTINGS,
      updatedBy: adminUid,
      updatedAt: now,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_initial_data');
  }
}

// --- Role & Auth Profile Helpers ---

export async function resolveUserAccessRole(
  uid: string,
  email?: string | null,
  emailVerified?: boolean,
): Promise<{
  isAdmin: boolean;
  staffProfile: StaffMember | null;
  userProfile: UserProfile | null;
}> {
  let isAdmin = false;
  let staffProfile: StaffMember | null = null;
  let userProfile: UserProfile | null = null;

  if (emailVerified && email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    isAdmin = true;
  } else {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      if (adminSnap.exists()) isAdmin = true;
    } catch {
      isAdmin = false;
    }
  }

  try {
    const staffSnap = await getDoc(doc(db, 'staff', uid));
    if (staffSnap.exists()) {
      const data = staffSnap.data() as StaffMember;
      if (data.active) staffProfile = data;
    } else if (emailVerified && email) {
      const staffEmailSnap = await getDoc(doc(db, 'staff_emails', email.toLowerCase()));
      if (staffEmailSnap.exists()) {
        const mapped = staffEmailSnap.data() as {
          email: string;
          staffId: string;
          name: string;
          branchId: BranchId;
          active: boolean;
        };
        if (mapped.active) {
          staffProfile = {
            id: uid,
            staffId: mapped.staffId,
            username: mapped.staffId.toLowerCase(),
            name: mapped.name,
            email: mapped.email,
            googleEmail: mapped.email,
            branchId: mapped.branchId,
            active: mapped.active,
            authUid: uid,
            createdBy: 'admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        }
      }
    }
  } catch {
    staffProfile = null;
  }

  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      userProfile = userSnap.data() as UserProfile;
    }
  } catch {
    userProfile = null;
  }

  return { isAdmin, staffProfile, userProfile };
}

export async function ensureCustomerProfile(input: {
  uid: string;
  fullName: string;
  email: string;
  mobile?: string;
  address?: string;
}): Promise<UserProfile> {
  const path = `users/${input.uid}`;
  try {
    const refDoc = doc(db, 'users', input.uid);
    const snap = await getDoc(refDoc);
    const now = new Date().toISOString();
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid: input.uid,
      fullName: input.fullName.trim() || 'Guest',
      mobile: input.mobile?.trim() || '',
      email: input.email.trim(),
      address: input.address?.trim() || '',
      role: 'customer',
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(refDoc, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCustomerProfile(
  uid: string,
  updates: { fullName: string; mobile: string; address: string },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: updates.fullName.trim(),
      mobile: updates.mobile.trim(),
      address: updates.address.trim(),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Booking Creation & Overlap Enforcement ---

export interface CreateBookingPayload {
  userId?: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string;
  customerAadhaar?: string;
  customerAddress?: string;
  branchId: BranchId;
  roomId: string;
  roomNumber: string;
  bookingType: '3-Hour' | 'Full-Day' | 'PG';
  pgBedNumbers?: number[];
  extraBeds?: number;
  guestsCount?: number;
  roomsCount?: number;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  startTimestamp: number;
  endTimestamp: number;
  totalAmount: number;
  advanceAmount: number;
  paymentMethod: 'Online' | 'UPI' | 'Cash' | 'OYO' | 'Other';
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  transactionId?: string;
  specialRequests?: string;
  enteredByRole: 'customer' | 'staff' | 'admin';
  enteredByStaffId?: string;
  enteredByStaffName?: string;
}

export async function createBookingAtomic(payload: CreateBookingPayload): Promise<Booking> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Authentication required before confirming a booking.');
  }

  // Re-verify live overlap against Firestore availability_locks
  try {
    const locksSnap = await getDocs(
      query(
        collection(db, 'availability_locks'),
        where('roomId', '==', payload.roomId),
        where('active', '==', true),
      ),
    );
    const activeLocks = locksSnap.docs.map((d) => d.data() as AvailabilityLock);
    for (const lock of activeLocks) {
      if (hasTimeOverlap(payload.startTimestamp, payload.endTimestamp, lock.startTimestamp, lock.endTimestamp)) {
        if (payload.bookingType === 'PG' && payload.pgBedNumbers?.length && lock.pgBedNumbers?.length) {
          const bedConflict = payload.pgBedNumbers.some((b) => lock.pgBedNumbers?.includes(b));
          if (bedConflict) {
            throw new Error('One or more selected PG beds are already booked for those dates.');
          }
        } else {
          throw new Error(`Room ${payload.roomNumber} is already booked during the selected dates/times.`);
        }
      }
    }
  } catch (err) {
    if (err instanceof Error && (err.message.includes('already booked') || err.message.includes('PG beds'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.LIST, 'availability_locks');
  }

  const now = new Date().toISOString();
  const bookingId = makeSafeId('bk');
  const lockId = makeSafeId('lk');
  const customerId = makeSafeId('cust');
  const paymentId = makeSafeId('pay');
  const bookingCode = generateBookingCode(payload.branchId);
  const remainingAmount = Math.max(0, payload.totalAmount - payload.advanceAmount);

  const bookingDoc: Booking = {
    id: bookingId,
    bookingCode,
    userId: payload.userId || currentUser.uid,
    customerId,
    customerName: payload.customerName.trim(),
    customerMobile: payload.customerMobile.trim(),
    ...(payload.customerEmail ? { customerEmail: payload.customerEmail.trim() } : {}),
    ...(payload.customerAadhaar ? { customerAadhaar: payload.customerAadhaar.trim() } : {}),
    ...(payload.customerAddress ? { customerAddress: payload.customerAddress.trim() } : {}),
    branchId: payload.branchId,
    roomId: payload.roomId,
    roomNumber: payload.roomNumber,
    bookingType: payload.bookingType,
    ...(payload.pgBedNumbers?.length ? { pgBedNumbers: payload.pgBedNumbers } : {}),
    extraBeds: payload.extraBeds ?? 0,
    guestsCount: payload.guestsCount ?? 1,
    roomsCount: payload.roomsCount ?? 1,
    checkInDate: payload.checkInDate,
    checkInTime: payload.checkInTime,
    checkOutDate: payload.checkOutDate,
    checkOutTime: payload.checkOutTime,
    startTimestamp: payload.startTimestamp,
    endTimestamp: payload.endTimestamp,
    totalAmount: payload.totalAmount,
    advanceAmount: payload.advanceAmount,
    remainingAmount,
    paymentMethod: payload.paymentMethod,
    paymentStatus: payload.paymentStatus,
    bookingStatus: payload.bookingStatus,
    ...(payload.transactionId ? { transactionId: payload.transactionId } : {}),
    ...(payload.specialRequests ? { specialRequests: payload.specialRequests.trim() } : {}),
    enteredByRole: payload.enteredByRole,
    ...(payload.enteredByStaffId ? { enteredByStaffId: payload.enteredByStaffId } : {}),
    ...(payload.enteredByStaffName ? { enteredByStaffName: payload.enteredByStaffName } : {}),
    createdBy: currentUser.uid,
    createdAt: now,
    updatedAt: now,
  };

  const lockDoc: AvailabilityLock = {
    id: lockId,
    bookingId,
    userId: payload.userId || currentUser.uid,
    branchId: payload.branchId,
    roomId: payload.roomId,
    bookingType: payload.bookingType,
    ...(payload.pgBedNumbers?.length ? { pgBedNumbers: payload.pgBedNumbers } : {}),
    startTimestamp: payload.startTimestamp,
    endTimestamp: payload.endTimestamp,
    active: payload.bookingStatus !== 'Cancelled' && payload.bookingStatus !== 'Checked Out' && payload.bookingStatus !== 'Completed',
    createdAt: now,
    updatedAt: now,
  };

  const customerDoc: CustomerRecord = {
    id: customerId,
    userId: payload.userId || currentUser.uid,
    fullName: payload.customerName.trim(),
    mobile: payload.customerMobile.trim(),
    ...(payload.customerEmail ? { email: payload.customerEmail.trim() } : {}),
    ...(payload.customerAadhaar ? { aadhaar: payload.customerAadhaar.trim() } : {}),
    ...(payload.customerAddress ? { address: payload.customerAddress.trim() } : {}),
    branchId: payload.branchId,
    createdBy: currentUser.uid,
    ...(payload.enteredByStaffId ? { enteredByStaffId: payload.enteredByStaffId } : {}),
    ...(payload.enteredByStaffName ? { enteredByStaffName: payload.enteredByStaffName } : {}),
    createdAt: now,
    updatedAt: now,
  };

  const paymentDoc: PaymentRecord = {
    id: paymentId,
    bookingId,
    bookingCode,
    userId: payload.userId || currentUser.uid,
    branchId: payload.branchId,
    totalAmount: payload.totalAmount,
    paidAmount: payload.advanceAmount,
    remainingAmount,
    method: payload.paymentMethod,
    status: payload.paymentStatus,
    ...(payload.transactionId ? { transactionId: payload.transactionId } : {}),
    paymentDate: now.slice(0, 10),
    createdBy: currentUser.uid,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'bookings', bookingId), bookingDoc);
    batch.set(doc(db, 'availability_locks', lockId), lockDoc);
    batch.set(doc(db, 'customers', customerId), customerDoc);
    batch.set(doc(db, 'payments', paymentId), paymentDoc);

    if (payload.enteredByRole === 'staff' || payload.enteredByRole === 'admin') {
      const logId = makeSafeId('log');
      const logDoc: ActivityLog = {
        id: logId,
        actorUid: currentUser.uid,
        actorRole: payload.enteredByRole,
        actorName: payload.enteredByStaffName || currentUser.email || 'Admin',
        ...(payload.enteredByStaffId ? { staffId: payload.enteredByStaffId } : {}),
        branchId: payload.branchId,
        action: `Created ${payload.bookingType} Booking (${bookingCode})`,
        targetCollection: 'bookings',
        targetId: bookingId,
        details: `Room ${payload.roomNumber} · ${payload.customerName} · ₹${payload.totalAmount}`,
        createdAt: now,
      };
      batch.set(doc(db, 'activity_logs', logId), logDoc);
    }

    await batch.commit();
    return bookingDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'bookings_batch');
  }
}

// --- Customer Queries & Self-Service Actions ---

export async function fetchCustomerBookings(uid: string): Promise<Booking[]> {
  try {
    const q = query(collection(db, 'bookings'), where('userId', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Booking)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function cancelCustomerBooking(bookingId: string): Promise<void> {
  const now = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      bookingStatus: 'Cancelled',
      updatedAt: now,
    });
    const locksSnap = await getDocs(
      query(collection(db, 'availability_locks'), where('bookingId', '==', bookingId)),
    );
    const batch = writeBatch(db);
    locksSnap.docs.forEach((d) => {
      batch.update(d.ref, { active: false, updatedAt: now });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function submitCustomerFeedback(input: {
  branchId: BranchId;
  bookingId?: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required to post feedback.');
  const id = makeSafeId('fb');
  const docData: FeedbackEntry = {
    id,
    userId: uid,
    customerName: input.customerName.trim(),
    branchId: input.branchId,
    ...(input.bookingId ? { bookingId: input.bookingId } : {}),
    rating: input.rating,
    comment: input.comment.trim(),
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'feedback', id), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `feedback/${id}`);
  }
}

// --- Staff Read-Only Queries & Directory Lookup ---

export async function lookupStaffLoginEmail(
  staffIdOrUsername: string,
): Promise<{ email: string; staffId: string; branchId: BranchId; active: boolean } | null> {
  const key = staffIdOrUsername.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (!key) return null;
  try {
    const snap = await getDoc(doc(db, 'staff_directory', key));
    if (!snap.exists()) return null;
    return snap.data() as { email: string; staffId: string; branchId: BranchId; active: boolean };
  } catch {
    return null;
  }
}

export async function fetchBranchOperationalData(branchId: BranchId): Promise<{
  bookings: Booking[];
  customers: CustomerRecord[];
  payments: PaymentRecord[];
}> {
  try {
    const [bSnap, cSnap, pSnap] = await Promise.all([
      getDocs(query(collection(db, 'bookings'), where('branchId', '==', branchId))),
      getDocs(query(collection(db, 'customers'), where('branchId', '==', branchId))),
      getDocs(query(collection(db, 'payments'), where('branchId', '==', branchId))),
    ]);
    return {
      bookings: bSnap.docs
        .map((d) => d.data() as Booking)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      customers: cSnap.docs
        .map((d) => d.data() as CustomerRecord)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      payments: pSnap.docs
        .map((d) => d.data() as PaymentRecord)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `branch_ops_${branchId}`);
  }
}

// --- Admin Super-Authority Operations ---

export async function fetchAdminDashboardData(): Promise<{
  bookings: Booking[];
  customers: CustomerRecord[];
  payments: PaymentRecord[];
  staff: StaffMember[];
  priceHistory: PriceHistoryEntry[];
  activityLogs: ActivityLog[];
}> {
  try {
    const [bSnap, cSnap, pSnap, sSnap, phSnap, alSnap] = await Promise.all([
      getDocs(collection(db, 'bookings')),
      getDocs(collection(db, 'customers')),
      getDocs(collection(db, 'payments')),
      getDocs(collection(db, 'staff')),
      getDocs(collection(db, 'price_history')),
      getDocs(collection(db, 'activity_logs')),
    ]);

    return {
      bookings: bSnap.docs.map((d) => d.data() as Booking).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      customers: cSnap.docs.map((d) => d.data() as CustomerRecord).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      payments: pSnap.docs.map((d) => d.data() as PaymentRecord).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      staff: sSnap.docs.map((d) => d.data() as StaffMember).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      priceHistory: phSnap.docs.map((d) => d.data() as PriceHistoryEntry).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      activityLogs: alSnap.docs.map((d) => d.data() as ActivityLog).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
  }
}

async function appendAdminLog(
  action: string,
  targetCollection: string,
  targetId: string,
  branchId: BranchId | 'all',
  details: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = makeSafeId('log');
  const log: ActivityLog = {
    id,
    actorUid: user.uid,
    actorRole: 'admin',
    actorName: user.displayName || user.email || 'Super Admin',
    branchId,
    action,
    targetCollection,
    targetId,
    details,
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'activity_logs', id), log);
}

export async function adminCreateStaff(input: {
  name: string;
  staffId: string;
  username: string;
  password: string;
  branchId: BranchId;
  googleEmail?: string;
}): Promise<{ staff: StaffMember; authProvisioned: boolean; note?: string }> {
  const adminUid = auth.currentUser?.uid || 'admin';
  const now = new Date().toISOString();
  const cleanStaffId = input.staffId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const cleanUsername = input.username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const derivedEmail = `${cleanUsername || cleanStaffId.toLowerCase()}@staff.blossominnlodge.in`;

  let staffUid = makeSafeId('stf');
  let authProvisioned = false;
  let note: string | undefined;

  try {
    const secondaryAuth = getSecondaryAuth();
    const cred = await createUserWithEmailAndPassword(secondaryAuth, derivedEmail, input.password);
    staffUid = cred.user.uid;
    authProvisioned = true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('operation-not-allowed')) {
      note =
        'Email/Password provider is not yet enabled in Firebase Console. Staff record saved with Google Email mapping.';
    } else if (msg.includes('email-already-in-use')) {
      note = 'Staff login email already exists in Firebase Auth.';
    }
  }

  const staffDoc: StaffMember = {
    id: staffUid,
    staffId: cleanStaffId,
    username: cleanUsername,
    name: input.name.trim(),
    email: derivedEmail,
    ...(input.googleEmail?.trim() ? { googleEmail: input.googleEmail.trim().toLowerCase() } : {}),
    branchId: input.branchId,
    active: true,
    authUid: staffUid,
    createdBy: adminUid,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'staff', staffUid), staffDoc);
    if (cleanStaffId) {
      batch.set(doc(db, 'staff_directory', cleanStaffId.toLowerCase()), {
        email: derivedEmail,
        staffId: cleanStaffId,
        branchId: input.branchId,
        active: true,
      });
    }
    if (cleanUsername) {
      batch.set(doc(db, 'staff_directory', cleanUsername), {
        email: derivedEmail,
        staffId: cleanStaffId,
        branchId: input.branchId,
        active: true,
      });
    }
    if (input.googleEmail?.trim()) {
      const gEmail = input.googleEmail.trim().toLowerCase();
      batch.set(doc(db, 'staff_emails', gEmail), {
        email: gEmail,
        staffId: cleanStaffId,
        name: input.name.trim(),
        branchId: input.branchId,
        active: true,
      });
    }
    await batch.commit();
    await appendAdminLog(
      'Created Staff Account',
      'staff',
      staffUid,
      input.branchId,
      `${input.name} (${cleanStaffId}) assigned to ${input.branchId}`,
    );
    return { staff: staffDoc, authProvisioned, note };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'staff_create');
  }
}

export async function adminUpdateStaff(
  staff: StaffMember,
  updates: Partial<Pick<StaffMember, 'branchId' | 'active' | 'name' | 'googleEmail'>>,
): Promise<void> {
  const now = new Date().toISOString();
  const next: StaffMember = { ...staff, ...updates, updatedAt: now };
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'staff', staff.id), next);
    batch.set(doc(db, 'staff_directory', staff.staffId.toLowerCase()), {
      email: staff.email,
      staffId: staff.staffId,
      branchId: next.branchId,
      active: next.active,
    });
    batch.set(doc(db, 'staff_directory', staff.username.toLowerCase()), {
      email: staff.email,
      staffId: staff.staffId,
      branchId: next.branchId,
      active: next.active,
    });
    if (next.googleEmail) {
      batch.set(doc(db, 'staff_emails', next.googleEmail.toLowerCase()), {
        email: next.googleEmail.toLowerCase(),
        staffId: next.staffId,
        name: next.name,
        branchId: next.branchId,
        active: next.active,
      });
    }
    await batch.commit();
    await appendAdminLog(
      'Updated Staff Account',
      'staff',
      staff.id,
      next.branchId,
      `${next.name} (${next.staffId}) · active=${next.active}`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `staff/${staff.id}`);
  }
}

export async function adminDeleteStaff(staff: StaffMember): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'staff', staff.id));
    batch.delete(doc(db, 'staff_directory', staff.staffId.toLowerCase()));
    batch.delete(doc(db, 'staff_directory', staff.username.toLowerCase()));
    if (staff.googleEmail) {
      batch.delete(doc(db, 'staff_emails', staff.googleEmail.toLowerCase()));
    }
    await batch.commit();
    await appendAdminLog(
      'Removed Staff Account',
      'staff',
      staff.id,
      staff.branchId,
      `${staff.name} (${staff.staffId})`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staff/${staff.id}`);
  }
}

export async function adminUpdateBooking(
  bookingId: string,
  updates: Partial<Booking>,
): Promise<void> {
  const now = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      ...updates,
      updatedAt: now,
    });

    if (updates.bookingStatus) {
      const deactivate =
        updates.bookingStatus === 'Cancelled' ||
        updates.bookingStatus === 'Checked Out' ||
        updates.bookingStatus === 'Completed';
      const locksSnap = await getDocs(
        query(collection(db, 'availability_locks'), where('bookingId', '==', bookingId)),
      );
      const batch = writeBatch(db);
      locksSnap.docs.forEach((d) => {
        batch.update(d.ref, {
          active: !deactivate,
          ...(updates.roomId ? { roomId: updates.roomId } : {}),
          updatedAt: now,
        });
      });
      await batch.commit();
    }

    await appendAdminLog(
      'Updated Booking',
      'bookings',
      bookingId,
      updates.branchId || 'all',
      `Status: ${updates.bookingStatus || 'fields updated'}`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function adminDeleteBooking(bookingId: string, branchId: BranchId): Promise<void> {
  try {
    await deleteDoc(doc(db, 'bookings', bookingId));
    const locksSnap = await getDocs(
      query(collection(db, 'availability_locks'), where('bookingId', '==', bookingId)),
    );
    const batch = writeBatch(db);
    locksSnap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    await appendAdminLog('Deleted Booking', 'bookings', bookingId, branchId, `Deleted booking ${bookingId}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bookings/${bookingId}`);
  }
}

export async function adminUpdateCustomer(
  customerId: string,
  updates: Partial<CustomerRecord>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'customers', customerId), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    await appendAdminLog(
      'Updated Customer Record',
      'customers',
      customerId,
      updates.branchId || 'all',
      `Updated ${updates.fullName || customerId}`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `customers/${customerId}`);
  }
}

export async function adminDeleteCustomer(customerId: string, branchId: BranchId): Promise<void> {
  try {
    await deleteDoc(doc(db, 'customers', customerId));
    await appendAdminLog('Deleted Customer Record', 'customers', customerId, branchId, customerId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `customers/${customerId}`);
  }
}

export async function adminUpdatePayment(
  payment: PaymentRecord,
  updates: { paidAmount: number; status: PaymentStatus; method: PaymentRecord['method']; transactionId?: string },
): Promise<void> {
  const now = new Date().toISOString();
  const remainingAmount = Math.max(0, payment.totalAmount - updates.paidAmount);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'payments', payment.id), {
      paidAmount: updates.paidAmount,
      remainingAmount,
      status: updates.status,
      method: updates.method,
      ...(updates.transactionId ? { transactionId: updates.transactionId } : {}),
      updatedAt: now,
    });
    batch.update(doc(db, 'bookings', payment.bookingId), {
      advanceAmount: updates.paidAmount,
      remainingAmount,
      paymentStatus: updates.status,
      paymentMethod: updates.method,
      ...(updates.transactionId ? { transactionId: updates.transactionId } : {}),
      updatedAt: now,
    });
    await batch.commit();
    await appendAdminLog(
      'Updated Payment Record',
      'payments',
      payment.id,
      payment.branchId,
      `${payment.bookingCode}: ${updates.status} (₹${updates.paidAmount})`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payments/${payment.id}`);
  }
}

export async function adminSaveRoom(room: Room): Promise<void> {
  const now = new Date().toISOString();
  try {
    await setDoc(doc(db, 'rooms', room.id), {
      ...room,
      updatedAt: now,
      createdBy: room.createdBy || auth.currentUser?.uid || 'admin',
    });
    await appendAdminLog(
      'Saved Room Configuration',
      'rooms',
      room.id,
      room.branchId,
      `Room ${room.roomNumber} (${room.status}, ₹${room.price})`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${room.id}`);
  }
}

export async function adminDeleteRoom(room: Room): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', room.id));
    await appendAdminLog('Deleted Room', 'rooms', room.id, room.branchId, `Removed ${room.roomNumber}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rooms/${room.id}`);
  }
}

export async function adminSavePgRoom(pgRoom: PgRoom): Promise<void> {
  try {
    await setDoc(doc(db, 'pg_rooms', pgRoom.id), {
      ...pgRoom,
      updatedAt: new Date().toISOString(),
    });
    await appendAdminLog(
      'Updated PG Room',
      'pg_rooms',
      pgRoom.id,
      'nahre',
      `${pgRoom.roomNumber} · ExtraBeds=${pgRoom.extraBedsEnabled} · Status=${pgRoom.status}`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pg_rooms/${pgRoom.id}`);
  }
}

export async function adminUpdatePricing(
  previous: PricingConfig,
  next: PricingConfig,
): Promise<void> {
  const adminActor = auth.currentUser?.email || auth.currentUser?.uid || 'admin';
  const now = new Date().toISOString();

  const changes: Array<{ category: string; oldPrice: number; newPrice: number }> = [];
  if (previous.fullDayRate !== next.fullDayRate) {
    changes.push({ category: 'Full-Day Room', oldPrice: previous.fullDayRate, newPrice: next.fullDayRate });
  }
  if (previous.threeHourRate !== next.threeHourRate) {
    changes.push({ category: '3-Hour Booking', oldPrice: previous.threeHourRate, newPrice: next.threeHourRate });
  }
  if (previous.extraBedRate !== next.extraBedRate) {
    changes.push({ category: 'Extra Bed', oldPrice: previous.extraBedRate, newPrice: next.extraBedRate });
  }
  if ((previous.pgRoomRate ?? 0) !== (next.pgRoomRate ?? 0)) {
    changes.push({ category: 'PG Room', oldPrice: previous.pgRoomRate ?? 0, newPrice: next.pgRoomRate ?? 0 });
  }
  if ((previous.pgBedRate ?? 0) !== (next.pgBedRate ?? 0)) {
    changes.push({ category: 'PG Bed', oldPrice: previous.pgBedRate ?? 0, newPrice: next.pgBedRate ?? 0 });
  }
  if ((previous.pgExtraBedRate ?? 0) !== (next.pgExtraBedRate ?? 0)) {
    changes.push({ category: 'PG Extra Bed', oldPrice: previous.pgExtraBedRate ?? 0, newPrice: next.pgExtraBedRate ?? 0 });
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'pricing', next.branchId), {
      ...next,
      updatedBy: adminActor,
      updatedAt: now,
    });

    for (const ch of changes) {
      const hid = makeSafeId('ph');
      const hist: PriceHistoryEntry = {
        id: hid,
        branchId: next.branchId,
        category: ch.category,
        oldPrice: ch.oldPrice,
        newPrice: ch.newPrice,
        updatedBy: adminActor,
        createdAt: now,
      };
      batch.set(doc(db, 'price_history', hid), hist);
    }

    await batch.commit();
    await appendAdminLog(
      'Updated Branch Pricing',
      'pricing',
      next.branchId,
      next.branchId,
      changes.map((c) => `${c.category}: ₹${c.oldPrice} -> ₹${c.newPrice}`).join('; ') || 'Saved pricing',
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pricing/${next.branchId}`);
  }
}

export async function adminUploadOrSaveImage(input: {
  file?: File;
  imageUrl?: string;
  branchId: BranchId | 'all';
  category: WebsiteImage['category'];
  title: string;
  description: string;
  isHero: boolean;
}): Promise<WebsiteImage> {
  const adminUid = auth.currentUser?.uid || 'admin';
  const id = makeSafeId('img');
  const now = new Date().toISOString();
  let finalUrl = input.imageUrl?.trim() || '';
  let storagePath = '';

  if (input.file) {
    storagePath = `website_images/${input.branchId}/${id}_${input.file.name.replace(/[^a-zA-Z0-9._-]/g, '')}`;
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, input.file);
    finalUrl = await getDownloadURL(storageRef);
  }

  if (!finalUrl) {
    throw new Error('Please choose an image file or provide an image URL.');
  }

  const imageDoc: WebsiteImage = {
    id,
    url: finalUrl,
    ...(storagePath ? { storagePath } : {}),
    branchId: input.branchId,
    category: input.category,
    title: input.title.trim(),
    description: input.description.trim(),
    isHero: input.isHero,
    createdBy: adminUid,
    createdAt: now,
  };

  try {
    await setDoc(doc(db, 'website_images', id), imageDoc);
    await appendAdminLog(
      'Added Website Image',
      'website_images',
      id,
      input.branchId,
      `${input.title} (${input.category})`,
    );
    return imageDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `website_images/${id}`);
  }
}

export async function adminDeleteWebsiteImage(image: WebsiteImage): Promise<void> {
  try {
    await deleteDoc(doc(db, 'website_images', image.id));
    await appendAdminLog('Removed Website Image', 'website_images', image.id, image.branchId, image.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `website_images/${image.id}`);
  }
}

export async function adminSaveSettings(settings: SiteSettings): Promise<void> {
  const adminActor = auth.currentUser?.email || auth.currentUser?.uid || 'admin';
  const now = new Date().toISOString();
  try {
    await setDoc(doc(db, 'settings', 'main'), {
      ...settings,
      id: 'main',
      updatedBy: adminActor,
      updatedAt: now,
    });
    await appendAdminLog('Updated Website Settings', 'settings', 'main', 'all', 'Updated contact & content settings');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/main');
  }
}

export { orderBy };
