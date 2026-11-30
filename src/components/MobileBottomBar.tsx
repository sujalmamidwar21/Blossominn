import { Building2, CalendarCheck, Home, Phone, Sparkles } from 'lucide-react';
import { useLodge } from '../context/LodgeContext';
import { AppPage } from '../types/lodge';

export function MobileBottomBar() {
  const { page, navigate, firebaseUser } = useLodge();

  // Hide inside staff/admin operational dashboards where their own tabs take focus
  if (page === 'staff-dashboard' || page === 'admin-dashboard') {
    return null;
  }

  const items: Array<{
    id: AppPage;
    label: string;
    icon: typeof Home;
    primary?: boolean;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'dhankawadi', label: 'Dhankawadi', icon: Building2 },
    { id: 'booking', label: 'Book', icon: CalendarCheck, primary: true },
    { id: 'nahre', label: 'Nahre & PG', icon: Sparkles },
    firebaseUser
      ? { id: 'my-bookings', label: 'My Stays', icon: CalendarCheck }
      : { id: 'contact', label: 'Contact', icon: Phone },
  ];

  return (
    <nav
      aria-label="Mobile Quick Navigation"
      className="lg:hidden no-print fixed bottom-0 left-0 right-0 z-40 bg-[#FAF8F5]/95 dark:bg-[#11100E]/95 backdrop-blur-md border-t border-stone-200/90 dark:border-stone-800/90 pb-safe"
    >
      <div className="grid grid-cols-5 h-[60px] items-center px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          if (item.primary) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className="flex flex-col items-center justify-center min-h-[44px] focus-visible:outline-2 focus-visible:outline-[#B88E41] rounded-lg"
              >
                <span
                  className={`flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-transform active:scale-95 ${
                    active
                      ? 'bg-[#B88E41] text-white shadow-sm'
                      : 'bg-[#161412] dark:bg-[#B88E41] text-[#FAF8F5] dark:text-[#11100E]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#B88E41] ${
                active
                  ? 'text-[#9A722C] dark:text-[#D4AF37] font-semibold'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] leading-tight whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
