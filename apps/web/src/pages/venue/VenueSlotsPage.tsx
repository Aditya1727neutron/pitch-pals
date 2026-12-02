import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../components/Toast';
import { SkeletonCard } from '../../components/UI';

export default function VenueSlotsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: dashData } = useQuery({
    queryKey: ['venue-portal-dashboard'],
    queryFn: () => apiFetch<any>('/api/venue-portal/dashboard'),
  });

  const venues = dashData?.venues || [];
  const [selectedId, setSelectedId] = useState('');
  const venueId = selectedId || venues[0]?.id;

  const { data: slotsData, isLoading } = useQuery({
    queryKey: ['venue-portal-slots', venueId],
    queryFn: () => apiFetch<{ slots: any[] }>(`/api/venue-portal/venues/${venueId}/slots`),
    enabled: Boolean(venueId),
  });

  const updateSlotMutation = useMutation({
    mutationFn: ({ slotId, isBlocked, discountPct }: { slotId: string; isBlocked?: boolean; discountPct?: number }) =>
      apiFetch(`/api/venue-portal/slots/${slotId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isBlocked, discountPct }),
      }),
    onSuccess: () => {
      toast('Slot updated!');
      queryClient.invalidateQueries({ queryKey: ['venue-portal-slots', venueId] });
      queryClient.invalidateQueries({ queryKey: ['venue-portal-dashboard'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const slots = slotsData?.slots || [];
  const dates = Array.from(new Set(slots.map((s) => s.date)));

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-3xl text-[var(--text)]">WEEKLY SLOT CALENDAR</h1>
          <p className="text-sm text-[var(--muted)]">
            Block maintenance slots, apply off-peak discounts, or inspect squad bookings.
          </p>
        </div>
        {venues.length > 0 && (
          <select
            value={venueId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="pp-input w-60 py-2 text-xs"
          >
            {venues.map((v: any) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
        )}
      </div>

      {isLoading ? (
        <SkeletonCard lines={6} />
      ) : (
        <div className="space-y-4">
          {dates.map((dt) => {
            const daySlots = slots.filter((s) => s.date === dt);
            return (
              <div key={dt} className="pp-card p-5 space-y-3">
                <h2 className="font-headline text-lg text-[var(--lime-text)]">{dt}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
                  {daySlots.map((sl) => (
                    <div
                      key={sl.id}
                      className={`p-3 rounded-xl border text-xs space-y-2 ${
                        sl.bookingId
                          ? 'bg-[var(--raised)] border-[var(--lime)]'
                          : sl.isBlocked
                            ? 'bg-[var(--bg)] border-[var(--red)]/50 opacity-75'
                            : 'bg-[var(--raised)] border-[var(--line)]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>{sl.startTime}–{sl.endTime}</span>
                        {sl.discountPct > 0 && (
                          <span className="text-[10px] text-[var(--amber)]">-{sl.discountPct}%</span>
                        )}
                      </div>

                      {sl.booking ? (
                        <div className="text-[11px]">
                          <p className="font-bold text-[var(--lime-text)]">
                            {sl.booking.squad?.name || sl.booking.user?.name}
                          </p>
                          <p className="text-[var(--muted)]">
                            {sl.booking.headcount} players · {sl.booking.bookingCode}
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateSlotMutation.mutate({ slotId: sl.id, isBlocked: !sl.isBlocked })
                            }
                            className="px-2 py-1 rounded border border-[var(--line)] font-semibold hover:border-[var(--lime)]"
                          >
                            {sl.isBlocked ? 'Unblock Slot' : 'Block Slot'}
                          </button>
                          {!sl.isBlocked && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSlotMutation.mutate({
                                  slotId: sl.id,
                                  discountPct: sl.discountPct > 0 ? 0 : 25,
                                })
                              }
                              className="px-2 py-1 rounded border border-[var(--line)] text-[var(--amber)] font-semibold"
                            >
                              {sl.discountPct > 0 ? 'Clear Discount' : '25% Off-Peak'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
