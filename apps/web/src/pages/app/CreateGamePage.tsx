import React, { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, MapPin, UserPlus, Users } from 'lucide-react';
import { apiFetch, SKILL_LEVELS, SPORTS, SPORT_POSITIONS } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { Avatar, SkeletonCard } from '../../components/UI';
import type { MapPin as PitchMapPin } from '../../components/PitchMap';

const PitchMap = lazy(() => import('../../components/PitchMap'));

function getLocalToday(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function CreateGamePage() {
  const { user, refreshMe } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [sport, setSport] = useState('Football');
  const [title, setTitle] = useState('Evening 5v5 · Squad Run');
  const [venueId, setVenueId] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [date, setDate] = useState(getLocalToday(0));
  const [startTime, setStartTime] = useState('19:00');
  const [endTime, setEndTime] = useState('20:00');
  const [playersNeeded, setPlayersNeeded] = useState(10);
  const [skillMin, setSkillMin] = useState('Beginner');
  const [skillMax, setSkillMax] = useState('Advanced');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'COLLEGE_ONLY' | 'INVITE_ONLY'>('PUBLIC');
  const [recurringWeekly, setRecurringWeekly] = useState(false);
  const [hostPosition, setHostPosition] = useState('Midfield');
  const [notes, setNotes] = useState('');

  // Post-publish auto-fill state
  const [createdGame, setCreatedGame] = useState<any>(null);
  const [suggestedPlayers, setSuggestedPlayers] = useState<any[]>([]);
  const [invitedIds, setInvitedIds] = useState<string[]>([]);

  const { data: venuesData } = useQuery({
    queryKey: ['venues-create-game'],
    queryFn: () => apiFetch<{ venues: any[] }>('/api/venues?maxDistance=30'),
  });

  const venues = venuesData?.venues || [];
  const chosenVenue = venues.find((v) => v.id === venueId) || venues[0];

  const { data: venueDetail } = useQuery({
    queryKey: ['venue-slots-for-game', chosenVenue?.id],
    queryFn: () => apiFetch<{ slots: any[] }>(`/api/venues/${chosenVenue.id}`),
    enabled: Boolean(chosenVenue?.id),
  });

  const availableSlots = (venueDetail?.slots || []).filter(
    (s: any) => s.date === date && !s.isBlocked && !s.bookingId
  );

  const hour = Number(startTime.split(':')[0]);
  const estimatedTotal = chosenVenue
    ? hour >= 18 && hour <= 21
      ? chosenVenue.peakPricePerHour
      : chosenVenue.pricePerHour
    : 800;
  const perHead = Math.ceil(estimatedTotal / Math.max(2, playersNeeded));

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ game: any; suggestedPlayers: any[] }>('/api/games', {
        method: 'POST',
        body: JSON.stringify({
          sport,
          title,
          venueId: chosenVenue?.id,
          slotId: selectedSlotId || undefined,
          date,
          startTime,
          endTime,
          playersNeeded: Number(playersNeeded),
          skillMin,
          skillMax,
          visibility,
          recurringWeekly,
          hostPosition,
          notes,
        }),
      }),
    onSuccess: (res) => {
      toast('Game posted! Auto-fill player matches ready.');
      refreshMe();
      setCreatedGame(res.game);
      setSuggestedPlayers(res.suggestedPlayers || []);
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const inviteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      apiFetch(`/api/games/${createdGame.id}/invite`, {
        method: 'POST',
        body: JSON.stringify({ userIds: ids }),
      }),
    onSuccess: (_r, ids) => {
      setInvitedIds((prev) => Array.from(new Set([...prev, ...ids])));
      toast(`Invited ${ids.length} matched player(s)!`);
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const venuePins: PitchMapPin[] = useMemo(
    () =>
      venues.map((v) => ({
        id: v.id,
        kind: 'venue',
        lat: v.lat,
        lng: v.lng,
        sport: v.sports?.[0],
        title: v.name,
        subtitle: `${v.area} · ${v.distanceKm} km`,
        meta: `₹${v.pricePerHour}/hr`,
        actionLabel: 'Pick this turf',
        onAction: () => {
          setVenueId(v.id);
          toast(`Selected ${v.name}`);
        },
      })),
    [venues, toast]
  );

  if (createdGame) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-page-enter">
        <div className="pp-card p-6 space-y-3 border-2 border-[var(--lime)]">
          <span className="text-xs font-bold uppercase text-[var(--lime-text)]">GAME LIVE ON MAP &amp; DISCOVER</span>
          <h1 className="font-headline text-3xl text-[var(--text)]">{createdGame.title}</h1>
          <p className="text-sm text-[var(--muted)]">
            {createdGame.date} · {createdGame.startTime}–{createdGame.endTime} · {chosenVenue?.name} · ₹{createdGame.costPerHead}/player held
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/app/games/${createdGame.id}`)}
              className="pp-btn-primary text-xs"
            >
              Open Game Room <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/games')}
              className="pp-btn-secondary text-xs"
            >
              View in Discover
            </button>
          </div>
        </div>

        <div className="pp-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-2xl text-[var(--text)]">AUTO-FILL SQUAD SUGGESTIONS</h2>
              <p className="text-xs text-[var(--muted)]">
                Top nearby players ranked by sport skill, distance to turf, and reliability score.
              </p>
            </div>
            {suggestedPlayers.length > 0 && (
              <button
                type="button"
                onClick={() => inviteMutation.mutate(suggestedPlayers.map((p) => p.id))}
                disabled={inviteMutation.isPending}
                className="pp-btn-primary text-xs"
              >
                <Users className="w-4 h-4" /> Invite All ({suggestedPlayers.length})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {suggestedPlayers.map((p) => {
              const isInvited = invitedIds.includes(p.id);
              return (
                <div key={p.id} className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={p.name} color={p.avatarColor} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text)] truncate">
                        {p.name} <span className="text-[var(--lime-text)]">{p.matchPct}%</span>
                      </p>
                      <p className="text-[11px] text-[var(--muted)] truncate">{p.reason}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isInvited}
                    onClick={() => inviteMutation.mutate([p.id])}
                    className={isInvited ? 'pp-btn-secondary text-xs py-1.5 px-3' : 'pp-btn-primary text-xs py-1.5 px-3'}
                  >
                    {isInvited ? 'Invited' : <><UserPlus className="w-3.5 h-3.5" /> Invite</>}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-page-enter">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
            STEP {step} OF 3 · SQUAD-FIRST GAME POST
          </span>
          <h1 className="font-headline text-3xl text-[var(--text)] mt-1">HOST A NEW GAME</h1>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {['1. Sport & Format', '2. Venue & Slot', '3. Rules & Split'].map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx + 1)}
            className={`p-2.5 rounded-xl border text-xs font-bold ${
              step === idx + 1
                ? 'bg-[var(--lime)] text-[var(--lime-ink)] border-[var(--lime)]'
                : step > idx + 1
                  ? 'bg-[var(--raised)] border-[var(--lime)]/50 text-[var(--text)]'
                  : 'border-[var(--line)] text-[var(--muted)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="pp-card p-6 space-y-6">
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-[var(--muted)]">Choose Sport</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {SPORTS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      setSport(sp);
                      setTitle(`${sp} Squad Session`);
                      const defPos = SPORT_POSITIONS[sp]?.[0] || 'Flex';
                      setHostPosition(defPos);
                      setPlayersNeeded(sp === 'Football' ? 10 : sp === 'Cricket' ? 12 : sp === 'Basketball' ? 6 : 4);
                    }}
                    className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between ${
                      sport === sp ? 'bg-[var(--raised)] border-[var(--lime)]' : 'border-[var(--line)] text-[var(--muted)]'
                    }`}
                  >
                    <span>{sp}</span>
                    {sport === sp && <Check className="w-4 h-4 text-[var(--lime-text)]" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-[var(--muted)]">Game Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="pp-input"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-[var(--muted)]">Your Position</label>
                <select value={hostPosition} onChange={(e) => setHostPosition(e.target.value)} className="pp-input">
                  {(SPORT_POSITIONS[sport] || ['Flex']).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                <p className="text-xs font-bold uppercase text-[var(--muted)]">Select Turf / Court</p>
                {venues.map((v) => {
                  const active = (chosenVenue?.id || '') === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVenueId(v.id)}
                      className={`w-full p-3 rounded-xl border text-left transition-colors ${
                        active ? 'bg-[var(--raised)] border-[var(--lime)]' : 'border-[var(--line)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-[var(--text)]">{v.name}</span>
                        <span className="text-xs font-bold text-[var(--lime-text)]">₹{v.pricePerHour}/hr</span>
                      </div>
                      <p className="text-xs text-[var(--muted)] mt-0.5">
                        {v.area} · {v.distanceKm} km · {v.sports.join(', ')}
                      </p>
                    </button>
                  );
                })}
              </div>

              <Suspense fallback={<SkeletonCard lines={4} />}>
                <PitchMap
                  center={{ lat: user?.lat ?? 28.5494, lng: user?.lng ?? 77.2001 }}
                  radiusKm={12}
                  pins={venuePins}
                  height="280px"
                />
              </Suspense>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-[var(--muted)]">Date</label>
                <input
                  type="date"
                  value={date}
                  min={getLocalToday(0)}
                  onChange={(e) => setDate(e.target.value)}
                  className="pp-input"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-[var(--muted)]">Start Time</label>
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="pp-input" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-[var(--muted)]">End Time</label>
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="pp-input" />
              </div>
            </div>

            {availableSlots.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-[var(--muted)]">
                  Available slots at {chosenVenue?.name} on {date} (click to auto-fill)
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableSlots.map((sl: any) => (
                    <button
                      key={sl.id}
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(sl.id);
                        setStartTime(sl.startTime);
                        setEndTime(sl.endTime);
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                        selectedSlotId === sl.id
                          ? 'bg-[var(--lime)] text-[var(--lime-ink)] border-[var(--lime)]'
                          : 'bg-[var(--raised)] border-[var(--line)]'
                      }`}
                    >
                      {sl.startTime}–{sl.endTime}
                      {sl.discountPct > 0 ? ` (${sl.discountPct}% off)` : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-[var(--muted)]">Total Players Needed</label>
                <input
                  type="number"
                  min={2}
                  max={22}
                  value={playersNeeded}
                  onChange={(e) => setPlayersNeeded(Number(e.target.value))}
                  className="pp-input"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-[var(--muted)]">Min Skill</label>
                <select value={skillMin} onChange={(e) => setSkillMin(e.target.value)} className="pp-input">
                  {SKILL_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-[var(--muted)]">Max Skill</label>
                <select value={skillMax} onChange={(e) => setSkillMax(e.target.value)} className="pp-input">
                  {SKILL_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-[var(--muted)]">Visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as any)}
                  className="pp-input"
                >
                  <option value="PUBLIC">Public (anyone matched nearby)</option>
                  <option value="COLLEGE_ONLY">My College Only ({user?.college || 'Campus'})</option>
                  <option value="INVITE_ONLY">Invite Only</option>
                </select>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] cursor-pointer self-end text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={recurringWeekly}
                  onChange={(e) => setRecurringWeekly(e.target.checked)}
                  className="accent-[var(--lime)]"
                />
                <span>Repeat weekly at this time</span>
              </label>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-[var(--muted)]">Match Notes (optional)</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Astro shoes only, bibs provided, split hold auto-refunds if not full."
                className="pp-input"
              />
            </div>

            <div className="p-4 rounded-xl bg-[var(--raised)] border border-[var(--lime)] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-[var(--lime-text)] uppercase">SPLIT-AND-HOLD PREVIEW</p>
                <p className="text-[var(--muted)]">
                  Venue total ₹{estimatedTotal} ÷ {playersNeeded} players · Held in wallet until squad fills
                </p>
              </div>
              <p className="font-headline text-3xl text-[var(--text)]">₹{perHead} / HEAD</p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-[var(--line)]">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => s - 1)}
            className="pp-btn-secondary text-sm disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>

          {step < 3 ? (
            <button type="button" onClick={() => setStep((s) => s + 1)} className="pp-btn-primary text-sm">
              Next <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending}
              className="pp-btn-primary text-sm"
            >
              {createMutation.isPending ? 'Publishing...' : 'Publish Game & Suggest Players'}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
