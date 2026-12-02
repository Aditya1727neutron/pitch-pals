import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../components/Toast';
import { SkeletonCard, StatusBadge } from '../../components/UI';

export default function VenueBookingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['venue-portal-bookings'],
    queryFn: () => apiFetch<{ bookings: any[] }>('/api/venue-portal/bookings'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch(`/api/venue-portal/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      toast('Booking status updated');
      queryClient.invalidateQueries({ queryKey: ['venue-portal-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['venue-portal-dashboard'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const bookings = data?.bookings || [];

  return (
    <div className="space-y-5 animate-page-enter">
      <div>
        <h1 className="font-headline text-3xl text-[var(--text)]">BOOKINGS &amp; COMMISSION LEDGER</h1>
        <p className="text-sm text-[var(--muted)]">
          All squad &amp; solo turf reservations across your venues with 12% commission breakdown.
        </p>
      </div>

      {isLoading ? (
        <SkeletonCard lines={6} />
      ) : (
        <div className="pp-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--line)] bg-[var(--raised)] text-[var(--muted)] uppercase">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Venue</th>
                <th className="py-3 px-4">Squad / Captain</th>
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4">Headcount</th>
                <th className="py-3 px-4">Gross ₹</th>
                <th className="py-3 px-4">12% Comm.</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 px-4 font-bold">{b.bookingCode}</td>
                  <td className="py-3 px-4 font-semibold">{b.venue.name}</td>
                  <td className="py-3 px-4">{b.squad?.name || b.user.name}</td>
                  <td className="py-3 px-4">{b.date} · {b.startTime}–{b.endTime}</td>
                  <td className="py-3 px-4">{b.headcount}</td>
                  <td className="py-3 px-4 font-bold">₹{b.totalAmount}</td>
                  <td className="py-3 px-4 text-[var(--muted)]">₹{b.commissionAmount}</td>
                  <td className="py-3 px-4"><StatusBadge status={b.status} /></td>
                  <td className="py-3 px-4">
                    {b.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        onClick={() => statusMutation.mutate({ id: b.id, status: 'COMPLETED' })}
                        className="text-[var(--lime-text)] font-bold hover:underline"
                      >
                        Mark Completed
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
