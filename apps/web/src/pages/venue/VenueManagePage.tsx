import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Save } from 'lucide-react';
import { apiFetch, SPORTS } from '../../lib/api';
import { useToast } from '../../components/Toast';
import { VenueCourtIllustration } from '../../components/SportArt';
import { SkeletonCard } from '../../components/UI';

const AMENITY_OPTS = [
  'Floodlights',
  'Parking',
  'Drinking Water',
  'Changing Room',
  'Washroom',
  'Cafeteria',
  'Equipment Rental',
  'First Aid',
];

export default function VenueManagePage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['venue-portal-dashboard'],
    queryFn: () => apiFetch<any>('/api/venue-portal/dashboard'),
  });

  const venues = data?.venues || [];
  const [selectedId, setSelectedId] = useState<string>('');
  const activeVenue = venues.find((v: any) => v.id === selectedId) || venues[0];

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [pricePerHour, setPricePerHour] = useState(800);
  const [peakPricePerHour, setPeakPricePerHour] = useState(1000);
  const [openHours, setOpenHours] = useState('06:00 - 23:00');
  const [description, setDescription] = useState('');
  const [sports, setSports] = useState<string[]>([]);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);

  useEffect(() => {
    if (!activeVenue) return;
    setSelectedId(activeVenue.id);
    setName(activeVenue.name);
    setAddress(activeVenue.address);
    setPricePerHour(activeVenue.pricePerHour);
    setPeakPricePerHour(activeVenue.peakPricePerHour);
    setOpenHours(activeVenue.openHours);
    setDescription(activeVenue.description || '');
    setSports(activeVenue.sports || []);
    setAmenities(activeVenue.amenities || []);
    setFeatured(Boolean(activeVenue.featured));
  }, [activeVenue?.id]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/venue-portal/venues/${activeVenue.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          address,
          pricePerHour: Number(pricePerHour),
          peakPricePerHour: Number(peakPricePerHour),
          openHours,
          description,
          sports,
          amenities,
          featured,
        }),
      }),
    onSuccess: () => {
      toast('Venue profile updated!');
      queryClient.invalidateQueries({ queryKey: ['venue-portal-dashboard'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  if (isLoading) return <SkeletonCard lines={6} />;
  if (!activeVenue) return <p className="text-sm text-[var(--muted)]">No venues found for this account.</p>;

  return (
    <div className="max-w-4xl space-y-6 animate-page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-3xl text-[var(--text)]">MANAGE VENUE PROFILE</h1>
          <p className="text-sm text-[var(--muted)]">Update pricing, sports, amenities, and featured status.</p>
        </div>
        {venues.length > 1 && (
          <select
            value={activeVenue.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="pp-input w-56 py-2 text-xs"
          >
            {venues.map((v: any) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
        )}
      </div>

      <div className="pp-card overflow-hidden">
        <VenueCourtIllustration sport={sports[0] || 'Football'} className="w-full h-40" />
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-[var(--muted)]">Venue Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="pp-input" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-[var(--muted)]">Open Hours</label>
              <input value={openHours} onChange={(e) => setOpenHours(e.target.value)} className="pp-input" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold uppercase text-[var(--muted)]">Full Address</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className="pp-input" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-[var(--muted)]">Off-Peak Rate (₹/hr)</label>
              <input
                type="number"
                value={pricePerHour}
                onChange={(e) => setPricePerHour(Number(e.target.value))}
                className="pp-input"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-[var(--muted)]">Peak Rate 6-9 PM (₹/hr)</label>
              <input
                type="number"
                value={peakPricePerHour}
                onChange={(e) => setPeakPricePerHour(Number(e.target.value))}
                className="pp-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase text-[var(--muted)]">Sports Offered</label>
            <div className="flex flex-wrap gap-2">
              {SPORTS.map((sp) => {
                const active = sports.includes(sp);
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() =>
                      setSports((p) => (p.includes(sp) ? (p.length > 1 ? p.filter((x) => x !== sp) : p) : [...p, sp]))
                    }
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
                      active ? 'bg-[var(--raised)] border-[var(--lime)]' : 'border-[var(--line)] text-[var(--muted)]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-[var(--lime-text)]" />} {sp}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase text-[var(--muted)]">Amenities</label>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTS.map((am) => {
                const active = amenities.includes(am);
                return (
                  <button
                    key={am}
                    type="button"
                    onClick={() =>
                      setAmenities((p) => (p.includes(am) ? p.filter((x) => x !== am) : [...p, am]))
                    }
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold ${
                      active ? 'bg-[var(--raised)] border-[var(--lime)]' : 'border-[var(--line)] text-[var(--muted)]'
                    }`}
                  >
                    {am}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold uppercase text-[var(--muted)]">Venue Description</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="pp-input" />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[var(--lime)]" />
            <span>Featured Listing Boost (prioritise this turf in nearby player feeds)</span>
          </label>

          <button
            type="button"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="pp-btn-primary text-sm"
          >
            <Save className="w-4 h-4" /> {saveMutation.isPending ? 'Saving...' : 'Save Venue Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
