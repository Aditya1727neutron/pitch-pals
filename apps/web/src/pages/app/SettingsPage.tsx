import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { LogOut, Moon, Sun, Trash2 } from 'lucide-react';
import { apiFetch, CityConfig } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../components/Toast';

export default function SettingsPage() {
  const { user, refreshMe, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [area, setArea] = useState(user?.area || 'Hauz Khas');
  const [radiusKm, setRadiusKm] = useState(user?.radiusKm ?? 10);
  const [shareLocation, setShareLocation] = useState(user?.shareLocation ?? true);
  const [showOnline, setShowOnline] = useState(user?.showOnline ?? true);
  const [notifyGameUpdates, setNotifyGameUpdates] = useState(user?.notifyGameUpdates ?? true);
  const [notifyChatMessages, setNotifyChatMessages] = useState(user?.notifyChatMessages ?? true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: configData } = useQuery({
    queryKey: ['public-config'],
    queryFn: () => apiFetch<{ city: CityConfig }>('/api/public/config'),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          area,
          radiusKm,
          shareLocation,
          showOnline,
          notifyGameUpdates,
          notifyChatMessages,
        }),
      }),
    onSuccess: () => {
      toast('Preferences saved!');
      refreshMe();
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiFetch('/api/auth/me', { method: 'DELETE' }),
    onSuccess: async () => {
      await logout();
      toast('Account deleted', 'info');
      navigate('/');
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const neighbourhoods = configData?.city?.neighbourhoods || [];

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-page-enter">
      <div>
        <h1 className="font-headline text-3xl text-[var(--text)]">SETTINGS &amp; PRIVACY</h1>
        <p className="text-sm text-[var(--muted)]">
          Control theme, discovery radius, privacy pins, and notifications.
        </p>
      </div>

      {/* Theme */}
      <div className="pp-card p-6 space-y-4">
        <h2 className="font-headline text-xl text-[var(--text)]">APPEARANCE</h2>
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: 'dark' as const, label: 'Ink Navy (Default)', icon: Moon },
            { id: 'light' as const, label: 'Chalk Light', icon: Sun },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`p-3.5 rounded-xl border text-sm font-bold flex items-center gap-2.5 ${
                  active ? 'bg-[var(--raised)] border-[var(--lime)]' : 'border-[var(--line)] text-[var(--muted)]'
                }`}
              >
                <Icon className="w-4 h-4 text-[var(--lime-text)]" /> {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Location & Privacy */}
      <div className="pp-card p-6 space-y-4">
        <h2 className="font-headline text-xl text-[var(--text)]">LOCATION &amp; PRIVACY</h2>
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase text-[var(--muted)]">Primary Neighbourhood</label>
          <select value={area} onChange={(e) => setArea(e.target.value)} className="pp-input">
            {neighbourhoods.map((n) => (
              <option key={n.name} value={n.name}>{n.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-bold uppercase">
            <span className="text-[var(--muted)]">Default Search Radius</span>
            <span className="text-[var(--lime-text)]">{radiusKm} km</span>
          </div>
          <input
            type="range"
            min={2}
            max={25}
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="w-full accent-[var(--lime)]"
          />
        </div>

        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--raised)] cursor-pointer text-sm">
          <span>Show my ~500m fuzzed pin on player discovery map</span>
          <input type="checkbox" checked={shareLocation} onChange={(e) => setShareLocation(e.target.checked)} className="accent-[var(--lime)]" />
        </label>

        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--raised)] cursor-pointer text-sm">
          <span>Show online presence dot in chat &amp; players</span>
          <input type="checkbox" checked={showOnline} onChange={(e) => setShowOnline(e.target.checked)} className="accent-[var(--lime)]" />
        </label>
      </div>

      {/* Notifications */}
      <div className="pp-card p-6 space-y-3">
        <h2 className="font-headline text-xl text-[var(--text)]">NOTIFICATIONS</h2>
        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--raised)] cursor-pointer text-sm">
          <span>Game fills, invites &amp; refund alerts</span>
          <input type="checkbox" checked={notifyGameUpdates} onChange={(e) => setNotifyGameUpdates(e.target.checked)} className="accent-[var(--lime)]" />
        </label>
        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--raised)] cursor-pointer text-sm">
          <span>Direct &amp; squad chat message alerts</span>
          <input type="checkbox" checked={notifyChatMessages} onChange={(e) => setNotifyChatMessages(e.target.checked)} className="accent-[var(--lime)]" />
        </label>
        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="pp-btn-primary text-sm"
        >
          {saveMutation.isPending ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>

      {/* Account Danger Zone */}
      <div className="pp-card p-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
          className="pp-btn-secondary text-sm"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="pp-btn-secondary text-sm text-[var(--red)] border-[var(--red)]/50"
          >
            <Trash2 className="w-4 h-4" /> Delete Account
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--red)] font-bold">Confirm permanent delete?</span>
            <button
              type="button"
              onClick={() => deleteMutation.mutate()}
              className="px-3 py-1.5 rounded-lg bg-[var(--red)] text-white text-xs font-bold"
            >
              Yes, Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="pp-btn-secondary text-xs py-1.5 px-3"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
