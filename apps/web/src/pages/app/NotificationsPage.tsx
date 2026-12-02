import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { EmptyState, SkeletonCard } from '../../components/UI';

export default function NotificationsPage() {
  const { setUnreadNotifications } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications-page'],
    queryFn: () => apiFetch<{ notifications: any[]; unreadCount: number }>('/api/notifications'),
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiFetch('/api/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      setUnreadNotifications(0);
      toast('All notifications marked read');
      queryClient.invalidateQueries({ queryKey: ['notifications-page'] });
    },
  });

  const markOne = async (id: string) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'POST' });
    setUnreadNotifications((c) => Math.max(0, c - 1));
    queryClient.invalidateQueries({ queryKey: ['notifications-page'] });
  };

  const list = data?.notifications || [];

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-page-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-headline text-3xl text-[var(--text)]">NOTIFICATIONS</h1>
          <p className="text-sm text-[var(--muted)]">Real-time game confirmations, invites, and refunds.</p>
        </div>
        {list.length > 0 && (
          <button type="button" onClick={() => markAllMutation.mutate()} className="pp-btn-secondary text-xs">
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {isLoading ? (
        <SkeletonCard lines={5} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="ALL CAUGHT UP"
          description="When teammates join your squad or venues confirm, updates land here."
        />
      ) : (
        <div className="space-y-2.5">
          {list.map((n) => (
            <div
              key={n.id}
              className={`pp-card p-4 flex items-start justify-between gap-4 ${
                !n.isRead ? 'border-l-4 border-l-[var(--lime)]' : ''
              }`}
            >
              <Link
                to={n.link || '/app'}
                onClick={() => !n.isRead && markOne(n.id)}
                className="flex-1 min-w-0"
              >
                <p className="text-sm font-bold text-[var(--text)]">{n.title}</p>
                <p className="text-xs text-[var(--muted)] mt-1">{n.body}</p>
                <p className="text-[11px] text-[var(--muted)] mt-1.5">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </Link>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markOne(n.id)}
                  className="text-xs font-bold text-[var(--lime-text)] hover:underline shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
