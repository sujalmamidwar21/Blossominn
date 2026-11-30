import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  Info,
  LogIn,
  LogOut,
  Menu,
  Moon,
  MoreVertical,
  Phone,
  ShieldCheck,
  Sun,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useLodge } from '../context/LodgeContext';
import { AppPage } from '../types/lodge';

export function BlossomLogoMark() {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="w-8 h-8 shrink-0"
    >
      <path
        d="M18 5C15.5 10 14 14.5 18 20C22 14.5 20.5 10 18 5Z"
        fill="#B88E41"
      />
      <path
        d="M18 20C12.5 16 8.5 12.5 7 8C11.5 10.5 15 14 18 20Z"
        fill="#D4AF37"
        fillOpacity="0.85"
      />
      <path
        d="M18 20C23.5 16 27.5 12.5 29 8C24.5 10.5 21 14 18 20Z"
        fill="#D4AF37"
        fillOpacity="0.85"
      />
      <path
        d="M18 21C12 20 7.5 18.5 4 15.5C7 20.5 11.5 23.5 18 23.5C24.5 23.5 29 20.5 32 15.5C28.5 18.5 24 20 18 21Z"
        fill="#9A722C"
      />
      <path
        d="M10 27.5C13.5 29.2 22.5 29.2 26 27.5"
        stroke="#B88E41"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Navbar() {
  const {
    page,
    navigate,
    darkMode,
    toggleDarkMode,
    firebaseUser,
    isAdmin,
    staffProfile,
    logout,
  } = useLodge();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelect = (target: AppPage) => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    navigate(target);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 pb-0.5 border-b-2 ${
      active
        ? 'text-[#161412] dark:text-[#F4EFE6] border-[#B88E41]'
        : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-stone-900 dark:hover:text-stone-100'
    }`;

  return (
    <header className="sticky top-0 z-40 no-print bg-[#FAF8F5]/95 dark:bg-[#11100E]/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800/80">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B88E41] rounded-md"
        >
          <BlossomLogoMark />
          <span className="font-display text-lg sm:text-2xl font-semibold tracking-tight text-[#161412] dark:text-[#F4EFE6]">
            Blossom Inn Lodge
          </span>
        </button>

        {/* Zone 2: Concise Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary Navigation">
          <button type="button" onClick={() => handleSelect('home')} className={navLinkClass(page === 'home')}>
            Home
          </button>
          <button
            type="button"
            onClick={() => handleSelect('dhankawadi')}
            className={navLinkClass(page === 'dhankawadi')}
          >
            Dhankawadi
          </button>
          <button
            type="button"
            onClick={() => handleSelect('nahre')}
            className={navLinkClass(page === 'nahre')}
          >
            Nahre &amp; PG
          </button>
          <button
            type="button"
            onClick={() => handleSelect('gallery')}
            className={navLinkClass(page === 'gallery')}
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => handleSelect('contact')}
            className={navLinkClass(page === 'contact')}
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Primary Action + Theme + Three-Dot Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('booking')}
            className="hidden sm:inline-flex px-4 py-2 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-[#FAF8F5] dark:text-[#11100E] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#2A2622] dark:hover:bg-[#C99E4E] transition-colors"
          >
            Book Room
          </button>

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[40px] min-h-[40px] sm:min-w-[38px] sm:min-h-[38px] flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Three-Dot Menu (⋮) */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Open account and portal menu"
              aria-expanded={menuOpen}
              className="min-w-[40px] min-h-[40px] sm:min-w-[38px] sm:min-h-[38px] flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl bg-white dark:bg-[#1C1A17] border border-stone-200 dark:border-stone-800 shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150"
              >
                {firebaseUser && (
                  <div className="px-4 py-2 border-b border-stone-100 dark:border-stone-800 mb-1">
                    <p className="text-xs text-stone-500 dark:text-stone-400">Signed in as</p>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                      {firebaseUser.displayName || firebaseUser.email}
                    </p>
                  </div>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelect('admin-dashboard')}
                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#9A722C] dark:text-[#D4AF37] hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Admin Dashboard
                  </button>
                )}

                {staffProfile && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelect('staff-dashboard')}
                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                  >
                    <UserCheck className="w-4 h-4" />
                    Staff Dashboard ({staffProfile.staffId})
                  </button>
                )}

                {firebaseUser && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelect('my-bookings')}
                      className="w-full px-4 py-2.5 text-left text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                    >
                      <CalendarCheck className="w-4 h-4" />
                      My Bookings
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelect('customer-profile')}
                      className="w-full px-4 py-2.5 text-left text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                    >
                      <UserCheck className="w-4 h-4" />
                      My Profile
                    </button>
                    <div className="my-1 border-t border-stone-100 dark:border-stone-800" />
                  </>
                )}

                {!firebaseUser && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelect('customer-login')}
                      className="w-full px-4 py-2.5 text-left text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                    >
                      <LogIn className="w-4 h-4" />
                      Customer Login
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelect('customer-register')}
                      className="w-full px-4 py-2.5 text-left text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                    >
                      <UserPlus className="w-4 h-4" />
                      Customer Register
                    </button>
                  </>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect('staff-login')}
                  className="w-full px-4 py-2.5 text-left text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                >
                  <Building2 className="w-4 h-4" />
                  Staff Sign In
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect('admin-login')}
                  className="w-full px-4 py-2.5 text-left text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin Login
                </button>

                <div className="my-1 border-t border-stone-100 dark:border-stone-800" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect('contact')}
                  className="w-full px-4 py-2.5 text-left text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                >
                  <Phone className="w-4 h-4" />
                  Contact
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect('about')}
                  className="w-full px-4 py-2.5 text-left text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 flex items-center gap-2.5"
                >
                  <Info className="w-4 h-4" />
                  About Blossom Inn Lodge
                </button>

                {(firebaseUser || isAdmin) && (
                  <>
                    <div className="my-1 border-t border-stone-100 dark:border-stone-800" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        void logout();
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2.5"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Toggle mobile navigation"
            aria-expanded={mobileNavOpen}
            className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-200"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden border-t border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#11100E] px-4 py-3 space-y-1">
          {[
            { id: 'home' as AppPage, label: 'Home' },
            { id: 'dhankawadi' as AppPage, label: 'Dhankawadi Lodge' },
            { id: 'nahre' as AppPage, label: 'Nahre Lodge & PG' },
            { id: 'gallery' as AppPage, label: 'Gallery' },
            { id: 'booking' as AppPage, label: 'Book a Room' },
            { id: 'about' as AppPage, label: 'About Us' },
            { id: 'contact' as AppPage, label: 'Contact Us' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                page === item.id
                  ? 'bg-[#EFE9DF] dark:bg-[#221F1B] text-[#161412] dark:text-[#F4EFE6]'
                  : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
