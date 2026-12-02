import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Crown, Plus, ShieldCheck, Wallet, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { SkeletonCard, StatusBadge } from '../../components/UI';

export default function WalletPage() {
  const { refreshMe } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [topupAmount, setTopupAmount] = useState(500);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [proMethod, setProMethod] = useState<'UPI' | 'CARD' | 'WALLET'>('UPI');

  const { data, isLoading } = useQuery({
    queryKey: ['wallet-overview'],
    queryFn: () => apiFetch<any>('/api/wallet'),
  });

  const topupMutation = useMutation({
    mutationFn: (amount: number) =>
      apiFetch('/api/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ amount, method: 'UPI' }),
      }),
    onSuccess: () => {
      toast(`₹${topupAmount} added to your demo wallet!`);
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['wallet-overview'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const proMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/wallet/premium', {
        method: 'POST',
        body: JSON.stringify({ paymentMethod: proMethod }),
      }),
    onSuccess: () => {
      toast('Pitch Pals Pro activated! Your Pro badge is now live.');
      setProModalOpen(false);
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['wallet-overview'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={5} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <div>
        <h1 className="font-headline text-3xl text-[var(--text)]">WALLET &amp; PITCH PALS PRO</h1>
        <p className="text-sm text-[var(--muted)]">
          Split-and-hold balances protect your cash until squads reach 100%.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Wallet Balance & Top-up */}
        <div className="lg:col-span-6 pp-card p-6 space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold uppercase text-[var(--muted)]">AVAILABLE BALANCE</span>
              <p className="font-headline text-5xl text-[var(--lime-text)] mt-1">
                ₹{data.walletBalance}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold uppercase text-[var(--muted)]">HELD FOR PENDING GAMES</span>
              <p className="font-headline text-2xl text-[var(--amber)] mt-1">₹{data.heldAmount}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--raised)] border border-[var(--line)] space-y-3">
            <p className="text-xs font-bold uppercase text-[var(--text)]">ADD MOCK MONEY (DEMO UPI)</p>
            <div className="flex flex-wrap gap-2">
              {[250, 500, 1000, 2000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTopupAmount(amt)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold ${
                    topupAmount === amt
                      ? 'bg-[var(--lime)] text-[var(--lime-ink)] border-[var(--lime)]'
                      : 'border-[var(--line)] text-[var(--muted)]'
                  }`}
                >
                  +₹{amt}
                </button>
              ))}
              <button
                type="button"
                onClick={() => topupMutation.mutate(topupAmount)}
                disabled={topupMutation.isPending}
                className="pp-btn-primary text-xs py-1.5 px-4 ml-auto"
              >
                <Plus className="w-3.5 h-3.5" /> Add ₹{topupAmount}
              </button>
            </div>
          </div>

          {data.heldGames?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-[var(--muted)]">ACTIVE ESCROW HOLDS</p>
              {data.heldGames.map((g: any) => (
                <Link
                  key={g.id}
                  to={`/app/games/${g.id}`}
                  className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-between text-xs hover:border-[var(--lime)]"
                >
                  <div>
                    <p className="font-bold text-[var(--text)]">{g.title}</p>
                    <p className="text-[var(--muted)]">{g.date} · {g.venue.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[var(--amber)]">₹{g.costPerHead} HELD</p>
                    <p className="text-[10px] text-[var(--muted)]">Refunds if unfilled</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Premium Card */}
        <div
          className={`lg:col-span-6 pp-card p-6 flex flex-col justify-between gap-5 ${
            data.isPremium ? 'border-2 border-[var(--lime)]' : ''
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--lime-text)]">
                <Crown className="w-4 h-4" /> PITCH PALS PRO
              </span>
              {data.isPremium ? (
                <span className="px-3 py-1 rounded-full bg-[var(--lime)] text-[var(--lime-ink)] text-xs font-extrabold">
                  ACTIVE PRO MEMBER
                </span>
              ) : (
                <span className="font-headline text-2xl text-[var(--text)]">₹49 / MONTH</span>
              )}
            </div>
            <h2 className="font-headline text-3xl text-[var(--text)]">
              {data.isPremium ? 'YOU HAVE PRO PRIORITY' : 'UPGRADE TO PRIORITY MATCHING'}
            </h2>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Priority waitlist &amp; auto-fill squad invitations</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Advanced skill, position &amp; reliability filters</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Unlimited recurring weekly turf schedules</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Verified Pro badge across campus ladders</li>
            </ul>
          </div>

          {!data.isPremium ? (
            <button
              type="button"
              onClick={() => setProModalOpen(true)}
              className="pp-btn-primary w-full text-sm"
            >
              <Crown className="w-4 h-4" /> Upgrade for ₹49/month
            </button>
          ) : (
            <div className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--lime)]/40 text-xs flex items-center gap-2 text-[var(--lime-text)] font-semibold">
              <ShieldCheck className="w-4 h-4" /> Pro perks active on your account.
            </div>
          )}
        </div>
      </div>

      {/* Transactions & Venue Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="pp-card p-6 space-y-4">
          <h2 className="font-headline text-xl text-[var(--text)]">TRANSACTIONS LEDGER</h2>
          <div className="divide-y divide-[var(--line)]">
            {(data.transactions || []).map((t: any) => (
              <div key={t.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-[var(--text)]">{t.description}</p>
                  <p className="text-[var(--muted)]">
                    {t.type} · {new Date(t.createdAt).toLocaleString()}
                  </p>
                </div>
                <span
                  className={`font-extrabold ${
                    t.type === 'TOPUP' || t.type === 'REFUND' ? 'text-[var(--lime-text)]' : 'text-[var(--text)]'
                  }`}
                >
                  {t.type === 'TOPUP' || t.type === 'REFUND' ? '+' : '-'}₹{t.amount}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="pp-card p-6 space-y-4">
          <h2 className="font-headline text-xl text-[var(--text)]">MY VENUE BOOKINGS</h2>
          {(data.bookings || []).length === 0 ? (
            <p className="text-xs text-[var(--muted)]">No direct venue bookings yet.</p>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {data.bookings.map((b: any) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-[var(--text)]">
                      {b.venue.name} · {b.bookingCode}
                    </p>
                    <p className="text-[var(--muted)]">
                      {b.date} · {b.startTime}–{b.endTime} · {b.headcount} players
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="font-bold">₹{b.totalAmount}</p>
                    <StatusBadge status={b.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pro Checkout Modal */}
      {proModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-md w-full p-6 space-y-4 animate-slot-pop">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl">PITCH PALS PRO CHECKOUT</h3>
              <button type="button" onClick={() => setProModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-between">
              <span className="text-sm font-bold">Monthly Pro Plan</span>
              <span className="font-headline text-2xl text-[var(--lime-text)]">₹49</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['UPI', 'CARD', 'WALLET'] as const).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setProMethod(pm)}
                  className={`py-2 rounded-lg border text-xs font-bold ${
                    proMethod === pm ? 'bg-[var(--lime)] text-[var(--lime-ink)] border-[var(--lime)]' : 'border-[var(--line)]'
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => proMutation.mutate()}
              disabled={proMutation.isPending}
              className="pp-btn-primary w-full text-sm"
            >
              {proMutation.isPending ? 'Activating Pro...' : `Pay ₹49 via ${proMethod} (Demo)`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
