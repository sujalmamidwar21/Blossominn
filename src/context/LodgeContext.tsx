import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from '../firebase';
import {
  AppPage,
  AvailabilityLock,
  BookingType,
  BranchId,
  BranchInfo,
  FeedbackEntry,
  PgRoom,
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
import {
  fetchPublicCatalog,
  resolveUserAccessRole,
  seedInitialFirestoreData,
} from '../services/lodgeService';

const VALID_PAGES = new Set<AppPage>([
  'home',
  'about',
  'dhankawadi',
  'nahre',
  'room-details',
  'gallery',
  'booking',
  'contact',
  'customer-register',
  'customer-login',
  'customer-profile',
  'my-bookings',
  'staff-login',
  'staff-dashboard',
  'admin-login',
  'admin-dashboard',
]);

function readPageFromHash(): AppPage {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim() as AppPage;
  return VALID_PAGES.has(raw) ? raw : 'home';
}

export interface BookingDraft {
  bookingType?: BookingType;
  checkInDate?: string;
  nonce?: number;
}

interface LodgeContextValue {
  page: AppPage;
  navigate: (
    next: AppPage,
    opts?: {
      branch?: BranchId;
      room?: Room | null;
      bookingType?: BookingType;
      checkInDate?: string;
    },
  ) => void;
  selectedBranch: BranchId;
  setSelectedBranch: (b: BranchId) => void;
  selectedRoom: Room | null;
  setSelectedRoom: (r: Room | null) => void;
  bookingDraft: BookingDraft | null;
  darkMode: boolean;
  toggleDarkMode: () => void;

  // Auth & Role
  firebaseUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminPasscodeToken: string | null;
  setAdminPasscodeToken: (token: string | null) => void;
  staffProfile: StaffMember | null;
  userProfile: UserProfile | null;
  refreshUserRole: () => Promise<void>;
  logout: () => Promise<void>;

  // Live Catalog
  branches: BranchInfo[];
  rooms: Room[];
  pgRooms: PgRoom[];
  pricing: PricingConfig[];
  images: WebsiteImage[];
  settings: SiteSettings;
  locks: AvailabilityLock[];
  feedback: FeedbackEntry[];
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
}

const LodgeContext = createContext<LodgeContextValue | null>(null);

export function LodgeProvider({ children }: { children: React.ReactNode }) {
  const [page, setPage] = useState<AppPage>(() => readPageFromHash());
  const [selectedBranch, setSelectedBranch] = useState<BranchId>('dhankawadi');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [bookingDraft, setBookingDraft] = useState<BookingDraft | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('blossom_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPasscodeToken, setAdminPasscodeToken] = useState<string | null>(null);
  const [staffProfile, setStaffProfile] = useState<StaffMember | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [branches, setBranches] = useState<BranchInfo[]>(SEED_BRANCHES);
  const [rooms, setRooms] = useState<Room[]>(SEED_ROOMS);
  const [pgRooms, setPgRooms] = useState<PgRoom[]>(SEED_PG_ROOMS);
  const [pricing, setPricing] = useState<PricingConfig[]>(SEED_PRICING);
  const [images, setImages] = useState<WebsiteImage[]>(SEED_IMAGES);
  const [settings, setSettings] = useState<SiteSettings>(SEED_SETTINGS);
  const [locks, setLocks] = useState<AvailabilityLock[]>([]);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>(SEED_FEEDBACK);
  const [catalogLoading, setCatalogLoading] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem('blossom_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [darkMode]);

  // Keep browser Back / Forward / swipe-back in sync with app pages
  useEffect(() => {
    const onHashChange = () => {
      const next = readPageFromHash();
      setPage(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const cat = await fetchPublicCatalog();
      setBranches(cat.branches);
      setRooms(cat.rooms);
      setPgRooms(cat.pgRooms);
      setPricing(cat.pricing);
      setImages(cat.images);
      setSettings(cat.settings);
      setLocks(cat.locks);
      setFeedback(cat.feedback);
    } catch {
      // Fallback gracefully to seed catalog if offline
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshUserRole = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) {
      setIsAdmin(false);
      setStaffProfile(null);
      setUserProfile(null);
      return;
    }
    const roleData = await resolveUserAccessRole(user.uid, user.email, user.emailVerified);
    setIsAdmin(roleData.isAdmin);
    setStaffProfile(roleData.staffProfile);
    setUserProfile(roleData.userProfile);

    if (roleData.isAdmin) {
      try {
        await seedInitialFirestoreData(user.uid);
        await refreshCatalog();
      } catch {
        // Ignore if already seeded
      }
    }
  }, [refreshCatalog]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await refreshUserRole();
      } else {
        setIsAdmin(false);
        setStaffProfile(null);
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [refreshUserRole]);

  const navigate = useCallback(
    (
      next: AppPage,
      opts?: {
        branch?: BranchId;
        room?: Room | null;
        bookingType?: BookingType;
        checkInDate?: string;
      },
    ) => {
      if (opts?.branch) setSelectedBranch(opts.branch);
      if (opts && 'room' in opts) setSelectedRoom(opts.room ?? null);
      if (opts?.bookingType || opts?.checkInDate) {
        setBookingDraft({
          bookingType: opts.bookingType,
          checkInDate: opts.checkInDate,
          nonce: Date.now(),
        });
      }
      setPage(next);
      const targetHash = next === 'home' ? '#/' : `#/${next}`;
      if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const logout = useCallback(async () => {
    setAdminPasscodeToken(null);
    await signOut(auth);
    setIsAdmin(false);
    setStaffProfile(null);
    setUserProfile(null);
    setPage('home');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '#/');
    }
  }, []);

  return (
    <LodgeContext.Provider
      value={{
        page,
        navigate,
        selectedBranch,
        setSelectedBranch,
        selectedRoom,
        setSelectedRoom,
        bookingDraft,
        darkMode,
        toggleDarkMode,
        firebaseUser,
        authReady,
        isAdmin: isAdmin || Boolean(adminPasscodeToken),
        adminPasscodeToken,
        setAdminPasscodeToken,
        staffProfile,
        userProfile,
        refreshUserRole,
        logout,
        branches,
        rooms,
        pgRooms,
        pricing,
        images,
        settings,
        locks,
        feedback,
        catalogLoading,
        refreshCatalog,
      }}
    >
      {children}
    </LodgeContext.Provider>
  );
}

export function useLodge() {
  const ctx = useContext(LodgeContext);
  if (!ctx) throw new Error('useLodge must be used within LodgeProvider');
  return ctx;
}
