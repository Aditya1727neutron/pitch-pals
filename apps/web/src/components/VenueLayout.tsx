import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  CalendarDays,
  ClipboardList,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from './Toast';
import { PitchLogo } from './SportArt';
import { Avatar } from './UI';

const VENUE_NAV = [
  { to: '/venue', label: 'Dashboard & Analytics', icon: LayoutDashboard, end: true },
  { to: '/venue/manage', label: 'Venue Profile', icon: Building2 },
  { to: '/venue/slots', label: 'Slot Calendar', icon: CalendarDays },
  { to: '/venue/bookings', label: 'Bookings & Payouts', icon: ClipboardList },
];

export default function VenueLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    toast('Signed out cleanly');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col lg:flex-row pitch-grain">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--line)] bg-[var(--surface)] z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--line)]">
          <Link to="/" className="flex items-center gap-2.5">
            <PitchLogo className="w-8 h-8" />
            <div>
              <span className="font-headline text-lg text-[var(--text)] block leading-none">PITCH PALS</span>
              <span className="text-[10px] font-bold uppercase text-[var(--lime-text)]">Venue Partner</span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {VENUE_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[var(--lime)] text-[var(--lime-ink)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--raised)]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--line)] space-y-2">
          <div className="flex items-center gap-3 p-2">
            <Avatar name={user.name} color={user.avatarColor} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">{user.name}</p>
              <p className="text-[11px] text-[var(--muted)] truncate">Partner · 12% commission</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--muted)] hover:text-[var(--red)] hover:bg-[var(--raised)]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-16 lg:pb-0">
        <header className="sticky top-0 z-20 h-16 border-b border-[var(--line)] bg-[var(--bg)] px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 lg:hidden">
            <PitchLogo className="w-7 h-7" />
            <span className="font-headline text-base">VENUE PORTAL</span>
          </div>
          <div className="hidden lg:block text-xs font-semibold text-[var(--muted)]">
            Partner Console · Pilot free listing · 12% booking commission
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surface)]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden pp-btn-secondary text-xs py-1.5 px-3"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[var(--surface)] border-t border-[var(--line)] grid grid-cols-4">
        {VENUE_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
                  isActive ? 'text-[var(--lime-text)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
