import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Heart, MapPin, Star, Users, Wallet, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { BookingQrSvg, VenueCourtIllustration } from '../../components/SportArt';
import { Avatar, SkeletonCard } from '../../components/UI';

export default function VenueDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { refreshMe } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedDate, setSelectedDate] = useState('');
  const [bookingSlot, setBookingSlot] = useState<any>(null);
  const [bookMode, setBookMode] = useState<'SQUAD' | 'SOLO'>('SQUAD');
  const [squadId, setSquadId] = useState('');
  const [headcount, setHeadcount] = useState(10);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'WALLET'>('UPI');
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['venue-detail', id],
    queryFn: () => apiFetch<any>(`/api/venues/${id}`),
    enabled: Boolean(id),
  });

  const { data: squadsData } = useQuery({
    queryKey: ['my-squads-for-booking'],
    queryFn: () => apiFetch<{ mySquads: any[] }>('/api/squads'),
  });

  const slots: any[] = data?.slots || [];
  const uniqueDates = Array.from(new Set(slots.map((s) => s.date)));

  useEffect(() => {
    if (!selectedDate && uniqueDates.length > 0) {
      setSelectedDate(uniqueDates[0]);
    }
    const preSlotId = searchParams.get('slot');
    if (preSlotId && slots.length > 0 && !bookingSlot) {
      const found = slots.find((s) => s.id === preSlotId && !s.isBlocked && !s.bookingId);
      if (found) {
        setSelectedDate(found.date);
        setBookingSlot(found);
      }
    }
  }, [uniqueDates.length, slots.length]);

  const bookMutation = useMutation({
    mutationFn: () =>
      apiFetch<any>(`/api/venues/${id}/book`, {
        method: 'POST',
        body: JSON.stringify({
          slotId: bookingSlot.id,
          mode: bookMode,
          squadId: bookMode === 'SQUAD' && squadId ? squadId : undefined,
          headcount: bookMode === 'SQUAD' ? Number(headcount) : 1,
          paymentMethod,
        }),
      }),
    onSuccess: (res) => {
      toast('Venue slot confirmed!');
      setConfirmedBooking(res);
      setBookingSlot(null);
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['venue-detail', id] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const favMutation = useMutation({
    mutationFn: () => apiFetch(`/api/venues/${id}/favourite`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['venue-detail', id] }),
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/venues/${id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      }),
    onSuccess: () => {
      toast('Review published!');
      setReviewComment('');
      queryClient.invalidateQueries({ queryKey: ['venue-detail', id] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  if (isLoading || !data?.venue) {
    return (
      <div className="space-y-4">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={6} />
      </div>
    );
  }

  const venue = data.venue;
  const daySlots = slots.filter((s) => s.date === selectedDate);
  const mySquads = squadsData?.mySquads || [];

  const getSlotPrice = (slot: any) => {
    const hr = Number(slot.startTime.split(':')[0]);
    const base = hr >= 18 && hr <= 21 ? venue.peakPricePerHour : venue.pricePerHour;
    return Math.round(base * (1 - slot.discountPct / 100));
  };

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Venue Header */}
      <div className="pp-card overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[var(--line)]">
          <VenueCourtIllustration sport={venue.sports?.[0] || 'Football'} className="w-full h-44" />
          <VenueCourtIllustration sport={venue.sports?.[1] || venue.sports?.[0] || 'Cricket'} className="hidden md:block w-full h-44 border-l border-[var(--line)]" />
          <div className="hidden md:flex flex-col justify-center p-6 bg-[var(--raised)] border-l border-[var(--line)]">
            <p className="text-xs font-bold uppercase text-[var(--lime-text)]">PARTNER RATES</p>
            <p className="font-headline text-3xl text-[var(--text)] mt-1">₹{venue.pricePerHour}/HR</p>
            <p className="text-xs text-[var(--muted)] mt-1">Peak (6-9 PM): ₹{venue.peakPricePerHour}/hr</p>
            <p className="text-xs text-[var(--muted)] mt-2">{venue.openHours}</p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {venue.sports.map((s: string) => (
                  <span key={s} className="text-xs font-bold uppercase px-2.5 py-0.5 rounded bg-[var(--raised)] text-[var(--lime-text)] border border-[var(--line)]">
                    {s}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--amber)]">
                  <Star className="w-4 h-4 fill-[var(--amber)]" /> {venue.rating} ({data.reviews?.length || 0} reviews)
                </span>
              </div>
              <h1 className="font-headline text-3xl sm:text-4xl text-[var(--text)] mt-2">{venue.name}</h1>
              <p className="text-sm text-[var(--muted)] flex items-center gap-1.5 mt-1">
                <MapPin className="w-4 h-4 text-[var(--lime-text)]" /> {venue.address} · {venue.distanceKm} km away
              </p>
            </div>
            <button type="button" onClick={() => favMutation.mutate()} className="pp-btn-secondary text-xs">
              <Heart className={`w-4 h-4 ${venue.isFavourite ? 'fill-[var(--red)] text-[var(--red)]' : ''}`} />
              {venue.isFavourite ? 'Favourited' : 'Save Venue'}
            </button>
          </div>

          {venue.description && <p className="text-sm text-[var(--muted)]">{venue.description}</p>}

          <div className="flex flex-wrap gap-2">
            {(venue.amenities || []).map((am: string) => (
              <span key={am} className="px-3 py-1 rounded-full bg-[var(--raised)] border border-[var(--line)] text-xs font-semibold">
                {am}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Booking Confirmation Banner */}
      {confirmedBooking && (
        <div className="pp-card p-6 border-2 border-[var(--lime)] flex flex-col sm:flex-row items-center justify-between gap-6 animate-slot-pop">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase text-[var(--lime-text)]">
              <CheckCircle2 className="w-4 h-4" /> SLOT LOCKED &amp; CONFIRMED
            </div>
            <h2 className="font-headline text-2xl text-[var(--text)]">
              BOOKING CODE: {confirmedBooking.booking.bookingCode}
            </h2>
            <p className="text-sm text-[var(--muted)]">
              {confirmedBooking.booking.date} · {confirmedBooking.booking.startTime}–{confirmedBooking.booking.endTime} ·
              Total ₹{confirmedBooking.booking.totalAmount} (Your share: ₹{confirmedBooking.perHeadCharge} · split {confirmedBooking.splitHeadcount} ways)
            </p>
          </div>
          <BookingQrSvg code={confirmedBooking.booking.bookingCode} />
        </div>
      )}

      {/* Weekly Slot Picker */}
      <div className="pp-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline text-2xl text-[var(--text)]">SELECT AN AVAILABLE SLOT</h2>
          <div className="flex flex-wrap gap-1.5">
            {uniqueDates.map((dt) => (
              <button
                key={dt}
                type="button"
                onClick={() => setSelectedDate(dt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  selectedDate === dt
                    ? 'bg-[var(--lime)] text-[var(--lime-ink)] border-[var(--lime)]'
                    : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {dt.slice(5)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
          {daySlots.map((sl) => {
            const booked = Boolean(sl.bookingId);
            const disabled = booked || sl.isBlocked;
            const price = getSlotPrice(sl);
            return (
              <button
                key={sl.id}
                type="button"
                disabled={disabled}
                onClick={() => setBookingSlot(sl)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  disabled
                    ? 'opacity-45 border-[var(--line)] bg-[var(--bg)] cursor-not-allowed'
                    : 'bg-[var(--raised)] border-[var(--line)] hover:border-[var(--lime)]'
                }`}
              >
                <p className="font-bold text-xs text-[var(--text)]">
                  {sl.startTime}–{sl.endTime}
                </p>
                <p className="text-xs font-extrabold text-[var(--lime-text)] mt-1">
                  {booked ? 'Booked' : sl.isBlocked ? 'Blocked' : `₹${price}`}
                </p>
                {sl.discountPct > 0 && !disabled && (
                  <span className="text-[10px] font-bold text-[var(--amber)]">{sl.discountPct}% off</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 pp-card p-6 space-y-4">
          <h2 className="font-headline text-2xl text-[var(--text)]">PLAYER REVIEWS</h2>
          <div className="space-y-3">
            {(data.reviews || []).map((r: any) => (
              <div key={r.id} className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)] space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar name={r.user.name} color={r.user.avatarColor} size="xs" />
                    <span className="text-xs font-bold text-[var(--text)]">{r.user.name}</span>
                  </div>
                  <span className="text-xs font-bold text-[var(--amber)]">★ {r.rating}/5</span>
                </div>
                <p className="text-xs text-[var(--muted)]">{r.comment}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 pp-card p-6 space-y-4 h-fit">
          <h3 className="font-headline text-xl text-[var(--text)]">LEAVE A REVIEW</h3>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setReviewRating(n)}
                className={`w-8 h-8 rounded-lg font-bold border text-xs ${
                  reviewRating >= n ? 'bg-[var(--lime)] text-[var(--lime-ink)] border-[var(--lime)]' : 'border-[var(--line)]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="How was the turf surface, lighting, and check-in?"
            className="pp-input text-sm"
          />
          <button
            type="button"
            onClick={() => reviewMutation.mutate()}
            disabled={reviewMutation.isPending || reviewComment.trim().length < 3}
            className="pp-btn-primary w-full text-sm"
          >
            Post Review
          </button>
        </div>
      </div>

      {/* Book Slot Modal */}
      {bookingSlot && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-md w-full p-6 space-y-4 animate-slot-pop">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl">CONFIRM VENUE SLOT</h3>
              <button type="button" onClick={() => setBookingSlot(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)] text-xs space-y-1">
              <p className="font-bold text-sm text-[var(--text)]">{venue.name}</p>
              <p className="text-[var(--muted)]">
                {bookingSlot.date} · {bookingSlot.startTime}–{bookingSlot.endTime} · Total ₹{getSlotPrice(bookingSlot)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'SQUAD', label: 'Book for my squad', sub: 'Split pay per head', icon: Users },
                { id: 'SOLO', label: 'Book for myself', sub: 'Pay full slot now', icon: Wallet },
              ].map((m) => {
                const Icon = m.icon;
                const active = bookMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setBookMode(m.id as any)}
                    className={`p-3 rounded-xl border text-left ${
                      active ? 'bg-[var(--raised)] border-[var(--lime)]' : 'border-[var(--line)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[var(--lime-text)] mb-1" />
                    <p className="text-xs font-bold">{m.label}</p>
                    <p className="text-[11px] text-[var(--muted)]">{m.sub}</p>
                  </button>
                );
              })}
            </div>

            {bookMode === 'SQUAD' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--muted)] mb-1">
                    Squad (optional)
                  </label>
                  <select value={squadId} onChange={(e) => setSquadId(e.target.value)} className="pp-input py-2 text-xs">
                    <option value="">Pick a squad...</option>
                    {mySquads.map((sq: any) => (
                      <option key={sq.id} value={sq.id}>{sq.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--muted)] mb-1">
                    Split Headcount
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={22}
                    value={headcount}
                    onChange={(e) => setHeadcount(Number(e.target.value))}
                    className="pp-input py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase text-[var(--muted)]">Payment Method (Mock Checkout)</p>
              <div className="grid grid-cols-3 gap-2">
                {(['UPI', 'CARD', 'WALLET'] as const).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`py-2 rounded-lg border text-xs font-bold ${
                      paymentMethod === pm ? 'bg-[var(--lime)] text-[var(--lime-ink)] border-[var(--lime)]' : 'border-[var(--line)]'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--raised)] flex items-center justify-between text-xs">
              <span className="text-[var(--muted)]">Your immediate share ({bookMode === 'SQUAD' ? `÷ ${headcount}` : 'Full'})</span>
              <span className="font-headline text-xl text-[var(--lime-text)]">
                ₹{bookMode === 'SQUAD' ? Math.ceil(getSlotPrice(bookingSlot) / Math.max(2, headcount)) : getSlotPrice(bookingSlot)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => bookMutation.mutate()}
              disabled={bookMutation.isPending}
              className="pp-btn-primary w-full text-sm"
            >
              {bookMutation.isPending ? 'Confirming slot...' : `Pay via ${paymentMethod} & Lock Slot`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
