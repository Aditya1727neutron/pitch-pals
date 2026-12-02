import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  CheckCheck,
  MapPin,
  Send,
  Smile,
  X,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { Avatar, EmptyState, SkeletonCard } from '../../components/UI';

const QUICK_EMOJIS = ['⚽', '🏏', '🏸', '🏀', '🔥', '🙌', '👍', '💪', '⏱️', '📍'];

export default function ChatPage() {
  const { user, socket, setUnreadChat } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('c'));
  const [filterType, setFilterType] = useState<'ALL' | 'GAME' | 'SQUAD' | 'DIRECT'>('ALL');
  const [draft, setDraft] = useState('');
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachMode, setAttachMode] = useState<'game' | 'venue' | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: convData, isLoading: convLoading } = useQuery({
    queryKey: ['chat-conversations'],
    queryFn: () => apiFetch<{ conversations: any[] }>('/api/chat/conversations'),
  });

  const conversations = convData?.conversations || [];

  useEffect(() => {
    if (!selectedId && conversations.length > 0 && window.innerWidth >= 768) {
      setSelectedId(conversations[0].id);
    }
  }, [conversations.length, selectedId]);

  useEffect(() => {
    const paramC = searchParams.get('c');
    if (paramC) setSelectedId(paramC);
  }, [searchParams]);

  const activeConv = conversations.find((c) => c.id === selectedId) || null;

  const { data: msgData, isLoading: msgLoading } = useQuery({
    queryKey: ['chat-messages', selectedId],
    queryFn: async () => {
      const res = await apiFetch<{ messages: any[]; otherReadStates: any[] }>(
        `/api/chat/conversations/${selectedId}/messages`
      );
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
      // Recalculate total unread
      const nextTotal = conversations
        .filter((c) => c.id !== selectedId)
        .reduce((s, c) => s + (c.unreadCount || 0), 0);
      setUnreadChat(nextTotal);
      return res;
    },
    enabled: Boolean(selectedId),
  });

  // For attaching game cards or venue locations
  const { data: gamesAttachData } = useQuery({
    queryKey: ['chat-attach-games'],
    queryFn: () => apiFetch<{ games: any[] }>('/api/games?maxDistance=25'),
    enabled: attachMode === 'game',
  });
  const { data: venuesAttachData } = useQuery({
    queryKey: ['chat-attach-venues'],
    queryFn: () => apiFetch<{ venues: any[] }>('/api/venues?maxDistance=25'),
    enabled: attachMode === 'venue',
  });

  // Socket room subscription & real-time events
  useEffect(() => {
    if (!socket || !selectedId) return;
    socket.emit('conversation:join', selectedId);

    const onMessage = (msg: any) => {
      if (msg.conversationId === selectedId) {
        queryClient.setQueryData(['chat-messages', selectedId], (old: any) => {
          if (!old) return { messages: [msg], otherReadStates: [] };
          const exists = old.messages.some((m: any) => m.id === msg.id);
          if (exists) return old;
          return { ...old, messages: [...old.messages, msg] };
        });
        // Mark read immediately when open
        if (msg.senderId !== user?.id) {
          apiFetch(`/api/chat/conversations/${selectedId}/read`, { method: 'POST' }).catch(() => {});
        }
      }
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
    };

    const onTyping = (payload: { conversationId: string; userId: string; userName: string; isTyping: boolean }) => {
      if (payload.conversationId === selectedId && payload.userId !== user?.id) {
        setTypingUser(payload.isTyping ? payload.userName : null);
      }
    };

    const onRead = (payload: { conversationId: string; userId: string; readAt: string }) => {
      if (payload.conversationId === selectedId && payload.userId !== user?.id) {
        queryClient.setQueryData(['chat-messages', selectedId], (old: any) => {
          if (!old) return old;
          const nextStates = (old.otherReadStates || []).map((st: any) =>
            st.userId === payload.userId ? { ...st, lastReadAt: payload.readAt } : st
          );
          return { ...old, otherReadStates: nextStates };
        });
      }
    };

    socket.on('message:new', onMessage);
    socket.on('typing:update', onTyping);
    socket.on('chat:read', onRead);

    return () => {
      socket.off('message:new', onMessage);
      socket.off('typing:update', onTyping);
      socket.off('chat:read', onRead);
    };
  }, [socket, selectedId, user?.id, queryClient]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgData?.messages?.length, typingUser]);

  const sendMutation = useMutation({
    mutationFn: (payload: { content: string; messageType?: string; metadata?: Record<string, unknown> }) =>
      apiFetch<{ message: any }>(`/api/chat/conversations/${selectedId}/messages`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      setDraft('');
      setAttachMode(null);
      if (socket && selectedId && user) {
        socket.emit('typing:stop', { conversationId: selectedId, userName: user.name });
      }
      queryClient.setQueryData(['chat-messages', selectedId], (old: any) => {
        if (!old) return { messages: [res.message], otherReadStates: [] };
        const exists = old.messages.some((m: any) => m.id === res.message.id);
        return exists ? old : { ...old, messages: [...old.messages, res.message] };
      });
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (!socket || !selectedId || !user) return;
    socket.emit('typing:start', { conversationId: selectedId, userName: user.name });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId: selectedId, userName: user.name });
    }, 1400);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !selectedId) return;
    sendMutation.mutate({ content: draft.trim(), messageType: 'TEXT' });
  };

  const filteredConversations = useMemo(() => {
    if (filterType === 'ALL') return conversations;
    return conversations.filter((c) => c.type === filterType);
  }, [conversations, filterType]);

  const messages = msgData?.messages || [];
  const otherReadStates = msgData?.otherReadStates || [];

  const isSeenByOther = (msgDate: string) => {
    const t = new Date(msgDate).getTime();
    return otherReadStates.some((st: any) => new Date(st.lastReadAt).getTime() >= t);
  };

  return (
    <div className="h-[calc(100vh-9.5rem)] lg:h-[calc(100vh-6.5rem)] pp-card overflow-hidden grid grid-cols-1 md:grid-cols-12 animate-page-enter">
      {/* Left: Conversations List */}
      <div
        className={`md:col-span-4 border-r border-[var(--line)] flex flex-col min-h-0 ${
          selectedId ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-4 border-b border-[var(--line)] space-y-3">
          <h1 className="font-headline text-2xl text-[var(--text)]">SQUAD CHAT</h1>
          <div className="grid grid-cols-4 gap-1 bg-[var(--raised)] p-1 rounded-xl text-[11px] font-bold">
            {(['ALL', 'GAME', 'SQUAD', 'DIRECT'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`py-1.5 rounded-lg ${
                  filterType === t ? 'bg-[var(--lime)] text-[var(--lime-ink)]' : 'text-[var(--muted)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--line)]">
          {convLoading ? (
            <div className="p-4"><SkeletonCard lines={3} /></div>
          ) : filteredConversations.length === 0 ? (
            <p className="text-xs text-[var(--muted)] p-6 text-center">No conversations in this category yet.</p>
          ) : (
            filteredConversations.map((c) => {
              const active = c.id === selectedId;
              const online = c.others?.some((o: any) => o.isOnline);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(c.id);
                    setSearchParams({ c: c.id });
                  }}
                  className={`w-full p-3.5 text-left flex items-start gap-3 transition-colors ${
                    active ? 'bg-[var(--raised)]' : 'hover:bg-[var(--raised)]/50'
                  }`}
                >
                  <Avatar
                    name={c.title}
                    color={c.others?.[0]?.avatarColor || '#B8F34A'}
                    size="md"
                    isOnline={online}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[var(--text)] truncate">{c.title}</p>
                      {c.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[var(--lime)] text-[var(--lime-ink)] text-[10px] font-extrabold">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-bold uppercase text-[var(--lime-text)] mt-0.5">{c.type}</p>
                    {c.lastMessage && (
                      <p className="text-xs text-[var(--muted)] truncate mt-0.5">
                        {c.lastMessage.senderName.split(' ')[0]}: {c.lastMessage.content}
                      </p>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Message Thread */}
      <div
        className={`md:col-span-8 flex flex-col min-h-0 ${
          selectedId ? 'flex' : 'hidden md:flex'
        }`}
      >
        {activeConv ? (
          <>
            {/* Thread Header */}
            <div className="p-4 border-b border-[var(--line)] flex items-center justify-between gap-3 bg-[var(--surface)]">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="md:hidden p-1.5 rounded-lg border border-[var(--line)]"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <Avatar
                  name={activeConv.title}
                  color={activeConv.others?.[0]?.avatarColor || '#B8F34A'}
                  size="sm"
                  isOnline={activeConv.others?.some((o: any) => o.isOnline)}
                />
                <div className="min-w-0">
                  <p className="font-headline text-lg text-[var(--text)] truncate">{activeConv.title}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {typingUser
                      ? `${typingUser} is typing...`
                      : activeConv.others?.some((o: any) => o.isOnline)
                        ? 'Active now · Real-time Socket.IO'
                        : `${activeConv.others?.length + 1} members`}
                  </p>
                </div>
              </div>
              {activeConv.gameId && (
                <Link to={`/app/games/${activeConv.gameId}`} className="pp-btn-secondary text-xs py-1.5 px-3 shrink-0">
                  View Game
                </Link>
              )}
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--bg)]/40">
              {msgLoading ? (
                <SkeletonCard lines={4} />
              ) : messages.length === 0 ? (
                <p className="text-xs text-[var(--muted)] text-center py-8">
                  Say hello! Seeded teammates reply automatically in 1–3s, or chat live across tabs.
                </p>
              ) : (
                messages.map((m: any, idx: number) => {
                  const mine = m.senderId === user?.id;
                  const dateLabel = new Date(m.createdAt).toLocaleDateString();
                  const prevDateLabel =
                    idx > 0 ? new Date(messages[idx - 1].createdAt).toLocaleDateString() : null;

                  return (
                    <React.Fragment key={m.id}>
                      {dateLabel !== prevDateLabel && (
                        <div className="flex justify-center py-1">
                          <span className="px-3 py-0.5 rounded-full text-[10px] font-bold bg-[var(--surface)] border border-[var(--line)] text-[var(--muted)]">
                            {dateLabel}
                          </span>
                        </div>
                      )}
                      <div className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                        {!mine && (
                          <Avatar name={m.sender.name} color={m.sender.avatarColor} size="xs" />
                        )}
                        <div
                          className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm space-y-1.5 ${
                            mine
                              ? 'bg-[var(--lime)] text-[var(--lime-ink)] rounded-br-sm'
                              : 'bg-[var(--surface)] border border-[var(--line)] text-[var(--text)] rounded-bl-sm'
                          }`}
                        >
                          {!mine && (
                            <p className="text-[11px] font-bold text-[var(--lime-text)]">{m.sender.name}</p>
                          )}

                          {m.messageType === 'GAME_CARD' && m.metadata && (
                            <Link
                              to={`/app/games/${m.metadata.gameId}`}
                              className={`block p-2.5 rounded-xl border ${
                                mine
                                  ? 'bg-[#0E1A2B]/10 border-[#0E1A2B]/25 text-[#0E1A2B]'
                                  : 'bg-[var(--raised)] border-[var(--lime)]/40 text-[var(--text)]'
                              }`}
                            >
                              <p className="text-[10px] font-bold uppercase">SHARED GAME</p>
                              <p className="font-bold text-xs">{String(m.metadata.title)}</p>
                              <p className="text-[11px] opacity-80">
                                {String(m.metadata.date)} · {String(m.metadata.startTime)} · ₹{String(m.metadata.costPerHead)}
                              </p>
                            </Link>
                          )}

                          {m.messageType === 'LOCATION_CARD' && m.metadata && (
                            <Link
                              to={`/app/venues/${m.metadata.venueId}`}
                              className={`block p-2.5 rounded-xl border ${
                                mine
                                  ? 'bg-[#0E1A2B]/10 border-[#0E1A2B]/25 text-[#0E1A2B]'
                                  : 'bg-[var(--raised)] border-[var(--lime)]/40 text-[var(--text)]'
                              }`}
                            >
                              <p className="text-[10px] font-bold uppercase flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> VENUE PIN
                              </p>
                              <p className="font-bold text-xs">{String(m.metadata.venueName)}</p>
                              <p className="text-[11px] opacity-80">{String(m.metadata.area)}</p>
                            </Link>
                          )}

                          <p className="leading-relaxed break-words">{m.content}</p>

                          <div
                            className={`flex items-center justify-end gap-1 text-[10px] ${
                              mine ? 'text-[#0E1A2B]/70' : 'text-[var(--muted)]'
                            }`}
                          >
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {mine && (
                              <CheckCheck
                                className={`w-3.5 h-3.5 ${
                                  isSeenByOther(m.createdAt) ? 'opacity-100' : 'opacity-45'
                                }`}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })
              )}
              {typingUser && (
                <div className="text-xs italic text-[var(--muted)] pl-9">{typingUser} is typing...</div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <div className="p-3 border-t border-[var(--line)] bg-[var(--surface)] relative space-y-2">
              {emojiOpen && (
                <div className="absolute bottom-16 left-3 pp-card p-2 flex gap-1.5 z-20">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        setDraft((d) => d + em);
                        setEmojiOpen(false);
                      }}
                      className="text-lg p-1 hover:bg-[var(--raised)] rounded"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSend} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEmojiOpen((o) => !o)}
                  aria-label="Emoji picker"
                  className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <Smile className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAttachMode('game')}
                  title="Share a game card"
                  aria-label="Share a game card"
                  className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--lime-text)]"
                >
                  <Calendar className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAttachMode('venue')}
                  title="Share venue location"
                  aria-label="Share venue location"
                  className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--lime-text)]"
                >
                  <MapPin className="w-4 h-4" />
                </button>

                <input
                  type="text"
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  placeholder="Write a message (try: 'Which turf?' or 'Can we make it 7:30?')..."
                  className="pp-input py-2 text-sm flex-1"
                />

                <button
                  type="submit"
                  disabled={!draft.trim() || sendMutation.isPending}
                  className="pp-btn-primary py-2 px-4 text-xs"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-6">
            <EmptyState
              icon={<Send className="w-6 h-6" />}
              title="PICK A CONVERSATION"
              description="Select a game, squad, or direct chat on the left to coordinate kickoff."
            />
          </div>
        )}
      </div>

      {/* Share Game / Venue Card Modal */}
      {attachMode && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-md w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-lg">
                {attachMode === 'game' ? 'SHARE A GAME CARD' : 'SHARE A VENUE PIN'}
              </h3>
              <button type="button" onClick={() => setAttachMode(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {attachMode === 'game'
                ? (gamesAttachData?.games || []).slice(0, 6).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        sendMutation.mutate({
                          content: `Check out ${g.title} at ${g.venue.name}!`,
                          messageType: 'GAME_CARD',
                          metadata: {
                            gameId: g.id,
                            title: g.title,
                            date: g.date,
                            startTime: g.startTime,
                            costPerHead: g.costPerHead,
                          },
                        })
                      }
                      className="w-full p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] hover:border-[var(--lime)] text-left text-xs"
                    >
                      <p className="font-bold text-[var(--text)]">{g.title}</p>
                      <p className="text-[var(--muted)]">{g.date} · {g.startTime} · ₹{g.costPerHead}</p>
                    </button>
                  ))
                : (venuesAttachData?.venues || []).slice(0, 6).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() =>
                        sendMutation.mutate({
                          content: `Let’s play at ${v.name} (${v.area})!`,
                          messageType: 'LOCATION_CARD',
                          metadata: { venueId: v.id, venueName: v.name, area: v.area },
                        })
                      }
                      className="w-full p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] hover:border-[var(--lime)] text-left text-xs"
                    >
                      <p className="font-bold text-[var(--text)]">{v.name}</p>
                      <p className="text-[var(--muted)]">{v.area} · ₹{v.pricePerHour}/hr</p>
                    </button>
                  ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
