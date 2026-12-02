import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, LocateFixed, Shield } from 'lucide-react';
import {
  apiFetch,
  CityConfig,
  SKILL_LEVELS,
  SPORTS,
  SPORT_POSITIONS,
  User,
  UserSportPref,
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { PublicNavbar } from '../components/PublicLayout';
import { VenueCourtIllustration } from '../components/SportArt';

const TIME_SLOTS = [
  'Morning (6-9 AM)',
  'Afternoon (4-6 PM)',
  'Evening (6-9 PM)',
  'Night (9-11 PM)',
];

const VENUE_AMENITIES = [
  'Floodlights',
  'Parking',
  'Drinking Water',
  'Changing Room',
  'Washroom',
  'Cafeteria',
  'Equipment Rental',
];

export default function OnboardingPage() {
  const { user, setUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const joinGameId = searchParams.get('join');

  const { data: configData } = useQuery({
    queryKey: ['public-config'],
    queryFn: () => apiFetch<{ city: CityConfig }>('/api/public/config'),
  });

  const neighbourhoods = configData?.city?.neighbourhoods || [
    { name: 'Hauz Khas', lat: 28.5494, lng: 77.2001 },
    { name: 'Saket', lat: 28.5245, lng: 77.2066 },
  ];

  // Player wizard state
  const [step, setStep] = useState(1);
  const [selectedSports, setSelectedSports] = useState<UserSportPref[]>([
    { sport: 'Football', level: 'Intermediate', position: 'Midfield' },
  ]);
  const [area, setArea] = useState(user?.area || 'Hauz Khas');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: user?.lat ?? 28.5494,
    lng: user?.lng ?? 77.2001,
  });
  const [radiusKm, setRadiusKm] = useState(10);
  const [weekdays, setWeekdays] = useState(true);
  const [weekends, setWeekends] = useState(true);
  const [slots, setSlots] = useState<string[]>(['Evening (6-9 PM)']);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  // Venue partner wizard state
  const [venueName, setVenueName] = useState('');
  const [venueSports, setVenueSports] = useState<string[]>(['Football']);
  const [venueAddress, setVenueAddress] = useState('');
  const [openHours, setOpenHours] = useState('06:00 - 23:00');
  const [pricePerHour, setPricePerHour] = useState(800);
  const [amenities, setAmenities] = useState<string[]>(['Floodlights', 'Parking', 'Drinking Water']);
  const [saving, setSaving] = useState(false);

  const isVenueOwner = user?.role === 'VENUE_OWNER';

  const togglePlayerSport = (sport: string) => {
    setSelectedSports((prev) => {
      const exists = prev.find((s) => s.sport === sport);
      if (exists) {
        return prev.length > 1 ? prev.filter((s) => s.sport !== sport) : prev;
      }
      const posList = SPORT_POSITIONS[sport] || ['Flex'];
      return [...prev, { sport, level: 'Intermediate', position: posList[0] }];
    });
  };

  const updateSportPref = (sport: string, field: 'level' | 'position', value: string) => {
    setSelectedSports((prev) =>
      prev.map((item) => (item.sport === sport ? { ...item, [field]: value } : item))
    );
  };

  const handleAreaSelect = (name: string) => {
    setArea(name);
    const found = neighbourhoods.find((n) => n.name === name);
    if (found) setCoords({ lat: found.lat, lng: found.lng });
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Browser GPS unavailable — choose your neighbourhood below.');
      return;
    }
    setGpsStatus('Requesting location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus('Location captured! Your public map pin will stay fuzzed by ~500m.');
      },
      () => {
        setGpsStatus('Location permission declined — using your selected area instead.');
      },
      { timeout: 6000 }
    );
  };

  const finishPlayer = async () => {
    setSaving(true);
    try {
      const data = await apiFetch<{ user: User }>('/api/auth/onboarding/player', {
        method: 'POST',
        body: JSON.stringify({
          sports: selectedSports,
          area,
          lat: coords.lat,
          lng: coords.lng,
          radiusKm,
          availability: { weekdays, weekends, slots },
        }),
      });
      setUser(data.user);
      toast('Profile calibrated! Welcome to Pitch Pals.');
      navigate(joinGameId ? `/app/games/${joinGameId}` : '/app', { replace: true });
    } catch (err: any) {
      toast(err.message || 'Could not save onboarding', 'error');
    } finally {
      setSaving(false);
    }
  };

  const finishVenue = async () => {
    if (venueName.trim().length < 3 || venueAddress.trim().length < 5) {
      toast('Enter venue name (3+ chars) and full address', 'error');
      return;
    }
    setSaving(true);
    try {
      const data = await apiFetch<{ user: User }>('/api/auth/onboarding/venue', {
        method: 'POST',
        body: JSON.stringify({
          venueName,
          sports: venueSports,
          area,
          address: venueAddress,
          pricePerHour: Number(pricePerHour),
          openHours,
          amenities,
        }),
      });
      setUser(data.user);
      toast('Venue onboarded with 7 days of live slots!');
      navigate('/venue', { replace: true });
    } catch (err: any) {
      toast(err.message || 'Could not create venue', 'error');
    } finally {
      setSaving(false);
    }
  };

  const totalSteps = isVenueOwner ? 3 : 4;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pitch-grain flex flex-col">
      <PublicNavbar />
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[var(--lime-text)]">
            <span>{isVenueOwner ? 'VENUE PARTNER ONBOARDING' : 'PLAYER SETUP WIZARD'}</span>
            <span>
              STEP {step} OF {totalSteps}
            </span>
          </div>
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${totalSteps}, 1fr)` }}>
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className="h-1.5 rounded-full transition-colors"
                style={{ backgroundColor: i + 1 <= step ? 'var(--lime)' : 'var(--line)' }}
              />
            ))}
          </div>
        </div>

        <div className="pp-card p-6 sm:p-8 space-y-6 animate-page-enter">
          {!isVenueOwner ? (
            <>
              {step === 1 && (
                <div className="space-y-4">
                  <h1 className="font-headline text-3xl text-[var(--text)]">WHICH SPORTS DO YOU PLAY?</h1>
                  <p className="text-sm text-[var(--muted)]">
                    Pick one or more sports so we can match you with open squads nearby.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {SPORTS.map((sport) => {
                      const active = selectedSports.some((s) => s.sport === sport);
                      return (
                        <button
                          key={sport}
                          type="button"
                          onClick={() => togglePlayerSport(sport)}
                          className={`p-3 rounded-xl border text-sm font-semibold text-left flex items-center justify-between ${
                            active
                              ? 'bg-[var(--raised)] border-[var(--lime)] text-[var(--text)]'
                              : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          <span>{sport}</span>
                          {active && <Check className="w-4 h-4 text-[var(--lime-text)]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h1 className="font-headline text-3xl text-[var(--text)]">SKILL LEVEL &amp; POSITIONS</h1>
                  <p className="text-sm text-[var(--muted)]">
                    Honest skill bands prevent mismatches and unlock better squad invites.
                  </p>
                  <div className="space-y-3">
                    {selectedSports.map((sp) => (
                      <div
                        key={sp.sport}
                        className="p-4 rounded-xl bg-[var(--raised)] border border-[var(--line)] space-y-3"
                      >
                        <p className="font-headline text-lg text-[var(--text)]">{sp.sport}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1">
                              Skill Level
                            </label>
                            <select
                              value={sp.level}
                              onChange={(e) => updateSportPref(sp.sport, 'level', e.target.value)}
                              className="pp-input"
                            >
                              {SKILL_LEVELS.map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  {lvl}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1">
                              Preferred Position
                            </label>
                            <select
                              value={sp.position}
                              onChange={(e) => updateSportPref(sp.sport, 'position', e.target.value)}
                              className="pp-input"
                            >
                              {(SPORT_POSITIONS[sp.sport] || ['Flex']).map((pos) => (
                                <option key={pos} value={pos}>
                                  {pos}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h1 className="font-headline text-3xl text-[var(--text)]">LOCATION &amp; RADIUS</h1>
                  <div className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-start gap-2.5 text-xs text-[var(--muted)]">
                    <Shield className="w-4 h-4 text-[var(--lime-text)] shrink-0 mt-0.5" />
                    <span>
                      We use your location solely to measure turf distances and find teammates nearby.
                      Public player map pins are automatically fuzzed by ~500 metres for privacy.
                    </span>
                  </div>

                  <button type="button" onClick={handleUseGps} className="pp-btn-secondary text-sm">
                    <LocateFixed className="w-4 h-4 text-[var(--lime-text)]" />
                    Share Browser Location
                  </button>
                  {gpsStatus && <p className="text-xs text-[var(--lime-text)]">{gpsStatus}</p>}

                  <div className="space-y-1.5">
                    <label htmlFor="onb-area" className="block text-xs font-bold uppercase text-[var(--muted)]">
                      Or choose neighbourhood manually
                    </label>
                    <select
                      id="onb-area"
                      value={area}
                      onChange={(e) => handleAreaSelect(e.target.value)}
                      className="pp-input"
                    >
                      {neighbourhoods.map((n) => (
                        <option key={n.name} value={n.name}>
                          {n.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-bold uppercase">
                      <span className="text-[var(--muted)]">Travel Radius</span>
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
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <h1 className="font-headline text-3xl text-[var(--text)]">WHEN DO YOU USUALLY PLAY?</h1>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Weekdays', active: weekdays, toggle: () => setWeekdays((w) => !w) },
                      { label: 'Weekends', active: weekends, toggle: () => setWeekends((w) => !w) },
                    ].map((d) => (
                      <button
                        key={d.label}
                        type="button"
                        onClick={d.toggle}
                        className={`p-3.5 rounded-xl border text-sm font-bold flex items-center justify-between ${
                          d.active ? 'bg-[var(--raised)] border-[var(--lime)]' : 'border-[var(--line)] text-[var(--muted)]'
                        }`}
                      >
                        <span>{d.label}</span>
                        {d.active && <Check className="w-4 h-4 text-[var(--lime-text)]" />}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase text-[var(--muted)]">Preferred Time Slots</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {TIME_SLOTS.map((slot) => {
                        const active = slots.includes(slot);
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() =>
                              setSlots((prev) =>
                                prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
                              )
                            }
                            className={`p-3 rounded-xl border text-xs font-semibold text-left flex items-center justify-between ${
                              active ? 'bg-[var(--raised)] border-[var(--lime)]' : 'border-[var(--line)] text-[var(--muted)]'
                            }`}
                          >
                            <span>{slot}</span>
                            {active && <Check className="w-4 h-4 text-[var(--lime-text)]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {step === 1 && (
                <div className="space-y-4">
                  <h1 className="font-headline text-3xl text-[var(--text)]">YOUR VENUE &amp; SPORTS</h1>
                  <div className="space-y-1.5">
                    <label htmlFor="v-name" className="block text-xs font-bold uppercase text-[var(--muted)]">
                      Venue / Turf Name
                    </label>
                    <input
                      id="v-name"
                      type="text"
                      placeholder="e.g. Hauz Khas Arena Turf"
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      className="pp-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase text-[var(--muted)]">Sports Offered</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {SPORTS.map((sport) => {
                        const active = venueSports.includes(sport);
                        return (
                          <button
                            key={sport}
                            type="button"
                            onClick={() =>
                              setVenueSports((prev) =>
                                prev.includes(sport)
                                  ? prev.length > 1
                                    ? prev.filter((s) => s !== sport)
                                    : prev
                                  : [...prev, sport]
                              )
                            }
                            className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                              active ? 'bg-[var(--raised)] border-[var(--lime)]' : 'border-[var(--line)] text-[var(--muted)]'
                            }`}
                          >
                            <span>{sport}</span>
                            {active && <Check className="w-3.5 h-3.5 text-[var(--lime-text)]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h1 className="font-headline text-3xl text-[var(--text)]">ADDRESS &amp; HOURS</h1>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase text-[var(--muted)]">Area</label>
                    <select value={area} onChange={(e) => handleAreaSelect(e.target.value)} className="pp-input">
                      {neighbourhoods.map((n) => (
                        <option key={n.name} value={n.name}>
                          {n.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="v-addr" className="block text-xs font-bold uppercase text-[var(--muted)]">
                      Full Street Address
                    </label>
                    <input
                      id="v-addr"
                      type="text"
                      placeholder="Plot 8, Block C Sports Complex"
                      value={venueAddress}
                      onChange={(e) => setVenueAddress(e.target.value)}
                      className="pp-input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="v-hrs" className="block text-xs font-bold uppercase text-[var(--muted)]">
                      Open Hours
                    </label>
                    <input
                      id="v-hrs"
                      type="text"
                      value={openHours}
                      onChange={(e) => setOpenHours(e.target.value)}
                      className="pp-input"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h1 className="font-headline text-3xl text-[var(--text)]">PRICING &amp; COURT PREVIEW</h1>
                  <div className="space-y-1.5">
                    <label htmlFor="v-price" className="block text-xs font-bold uppercase text-[var(--muted)]">
                      Base Hourly Rate (₹ / hr)
                    </label>
                    <input
                      id="v-price"
                      type="number"
                      min={200}
                      max={10000}
                      value={pricePerHour}
                      onChange={(e) => setPricePerHour(Number(e.target.value))}
                      className="pp-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase text-[var(--muted)]">Amenities</p>
                    <div className="flex flex-wrap gap-2">
                      {VENUE_AMENITIES.map((am) => {
                        const active = amenities.includes(am);
                        return (
                          <button
                            key={am}
                            type="button"
                            onClick={() =>
                              setAmenities((p) => (p.includes(am) ? p.filter((x) => x !== am) : [...p, am]))
                            }
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                              active ? 'bg-[var(--raised)] border-[var(--lime)] text-[var(--text)]' : 'border-[var(--line)] text-[var(--muted)]'
                            }`}
                          >
                            {am}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="rounded-xl overflow-hidden border border-[var(--line)]">
                    <VenueCourtIllustration sport={venueSports[0] || 'Football'} className="w-full h-32" />
                    <div className="p-3 bg-[var(--raised)] flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--text)]">{venueName || 'Your Turf Preview'}</span>
                      <span className="text-[var(--lime-text)] font-bold">₹{pricePerHour}/hr · Pilot free</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="pp-btn-secondary text-sm disabled:opacity-40"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>

            {step < totalSteps ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="pp-btn-primary text-sm"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={isVenueOwner ? finishVenue : finishPlayer}
                className="pp-btn-primary text-sm"
              >
                {saving ? 'Finishing...' : isVenueOwner ? 'Launch Venue Portal' : 'Enter Pitch Pals'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
