import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Home,
  Compass,
  PlusCircle,
  Users,
  MapPin,
  Shield,
  MessageSquare,
  Radar,
  Trophy,
  Wallet,
  Settings,
  Bell,
  Search,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  Crown,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { PitchLogo } from './SportArt';
import { Avatar } from './UI';
import { useToast } from './Toast';

const NAV_ITEMS = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/games', label: 'Discover Games', icon: Compass },
  { to: '/app/games/new', label: 'Create Game', icon: PlusCircle },
  { to: '/app/players', label: 'Find Players', icon: Users },
  { to: '/app/venues', label: 'Venues & Turfs', icon: MapPin },
  { to: '/app/squads', label: 'Squad Builder', icon: Shield },
  { to: '/app/chat', label: 'Chat', icon: MessageSquare, hasBadge: true },
  { to: '/app/live', label: 'Live Nearby', icon: Radar },
  { to: '/app/ladder', label: 'Campus Ladder', icon: Trophy },
  { to: '/app/wallet', label: 'Wallet & Pro', icon: Wallet },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export default function AppLayout() {
  const { user, unreadNotifications, unreadChat, setUnreadNotifications, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications-dropdown'],
    queryFn: () => apiFetch<{ notifications: any[]; unreadCount: number }>('/api/notifications'),
    enabled: notifOpen,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/app/games?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    setUnreadNotifications(0);
    queryClient.invalidateQueries({ queryKey: ['notifications-dropdown'] });
    toast('All notifications marked read');
  };

  const handleLogout = async () => {
    await logout();
    toast('Signed out cleanly');
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col lg:flex-row pitch-grain">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--line)] bg-[var(--surface)] z-30">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-[var(--line)]">
          <Link to="/" className="flex items-center gap-2.5">
            <PitchLogo className="w-8 h-8" />
            <span className="font-headline text-xl text-[var(--text)]">PITCH PALS</span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[var(--lime)] text-[var(--lime-ink)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--raised)]'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.hasBadge && unreadChat > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-extrabold rounded-full bg-[var(--red)] text-white">
                    {unreadChat}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--line)] space-y-2">
          <Link
            to="/app/profile"
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--raised)] transition-colors"
          >
            <Avatar name={user.name} color={user.avatarColor} size="sm" isOnline />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[var(--text)] truncate flex items-center gap-1">
                {user.name}
                {user.isPremium && <Crown className="w-3.5 h-3.5 text-[var(--lime-text)] shrink-0" />}
              </p>
              <p className="text-[11px] text-[var(--muted)] truncate">
                {user.area} · {user.reliabilityScore}% rel.
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--muted)] hover:text-[var(--red)] hover:bg-[var(--raised)]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-16 lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 border-b border-[var(--line)] bg-[var(--bg)] px-3 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 lg:hidden shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 rounded-lg border border-[var(--line)] text-[var(--text)]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/app" className="flex items-center gap-2">
              <PitchLogo className="w-7 h-7" />
              <span className="hidden sm:inline font-headline text-base text-[var(--text)]">PITCH PALS</span>
            </Link>
          </div>

          <form onSubmit={handleSearch} className="hidden md:flex items-center relative max-w-md flex-1">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search games, sports, or venues..."
              aria-label="Search games or venues"
              className="pp-input pl-9 py-1.5 text-sm"
            />
          </form>

          <div className="flex items-center gap-1.5 sm:gap-3 ml-auto shrink-0">
            <Link
              to="/app/wallet"
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--line)] text-xs font-bold hover:border-[var(--lime)]"
            >
              <Wallet className="w-3.5 h-3.5 text-[var(--lime-text)]" />
              <span>₹{user.walletBalance ?? 0}</span>
              {user.isPremium && (
                <span className="hidden sm:inline ml-1 px-1.5 py-0.2 rounded bg-[var(--lime)] text-[var(--lime-ink)] text-[10px]">
                  PRO
                </span>
              )}
            </Link>

            <Link
              to="/app/chat"
              aria-label="Open chat"
              className="relative p-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--raised)]"
            >
              <MessageSquare className="w-4 h-4 text-[var(--text)]" />
              {unreadChat > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--lime)] text-[var(--lime-ink)] text-[10px] font-extrabold flex items-center justify-center">
                  {unreadChat}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--raised)]"
              >
                <Bell className="w-4 h-4 text-[var(--text)]" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--red)] text-white text-[10px] font-extrabold flex items-center justify-center">
                    {unreadNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 pp-card p-3 z-50 space-y-2.5 animate-slot-pop">
                  <div className="flex items-center justify-between border-b border-[var(--line)] pb-2">
                    <span className="font-headline text-sm text-[var(--text)]">NOTIFICATIONS</span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs font-semibold text-[var(--lime-text)] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {(notifData?.notifications || []).slice(0, 6).map((n) => (
                      <Link
                        key={n.id}
                        to={n.link || '/app/notifications'}
                        onClick={() => setNotifOpen(false)}
                        className={`block p-2.5 rounded-xl border text-xs ${
                          n.isRead
                            ? 'border-[var(--line)] text-[var(--muted)]'
                            : 'border-[var(--lime)]/40 bg-[var(--raised)] text-[var(--text)]'
                        }`}
                      >
                        <p className="font-bold text-[var(--text)]">{n.title}</p>
                        <p className="text-[11px] text-[var(--muted)] mt-0.5">{n.body}</p>
                      </Link>
                    ))}
                    {(!notifData?.notifications || notifData.notifications.length === 0) && (
                      <p className="text-xs text-[var(--muted)] py-3 text-center">No notifications yet.</p>
                    )}
                  </div>
                  <Link
                    to="/app/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block text-center text-xs font-bold text-[var(--lime-text)] pt-1 border-t border-[var(--line)]"
                  >
                    View all notifications →
                  </Link>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--raised)]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link to="/app/profile" className="hidden sm:inline-flex">
              <Avatar name={user.name} color={user.avatarColor} size="sm" />
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (5 core items) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[var(--surface)] border-t border-[var(--line)] grid grid-cols-5"
      >
        {[
          { to: '/app', label: 'Home', icon: Home, end: true },
          { to: '/app/games', label: 'Discover', icon: Compass },
          { to: '/app/chat', label: 'Chat', icon: MessageSquare, badge: unreadChat },
          { to: '/app/live', label: 'Map', icon: Radar },
          { to: '/app/profile', label: 'Profile', icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold relative ${
                  isActive ? 'text-[var(--lime-text)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="absolute top-1.5 right-4 w-4 h-4 rounded-full bg-[var(--red)] text-white text-[9px] flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      {/* Mobile Drawer for full menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70 flex">
          <div className="w-72 bg-[var(--surface)] h-full border-r border-[var(--line)] p-4 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <PitchLogo className="w-7 h-7" />
                <span className="font-headline text-lg">PITCH PALS</span>
              </div>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
                <X className="w-5 h-5 text-[var(--muted)]" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                        isActive ? 'bg-[var(--lime)] text-[var(--lime-ink)]' : 'text-[var(--text)]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-[var(--red)] border border-[var(--line)]"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}
    </div>
  );
}
