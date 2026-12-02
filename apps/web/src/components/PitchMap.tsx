import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed, Search } from 'lucide-react';

export interface MapPin {
  id: string;
  kind: 'game' | 'player' | 'venue';
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  badge?: string;
  sport?: string;
  meta?: string;
  actionLabel?: string;
  onAction?: () => void;
}

function createPinIcon(kind: MapPin['kind'], sport?: string): L.DivIcon {
  const bg = kind === 'game' ? '#B8F34A' : kind === 'venue' ? '#0E1A2B' : '#1E3350';
  const stroke = kind === 'game' ? '#0E1A2B' : '#B8F34A';
  const glyph =
    kind === 'game'
      ? (sport || 'G').slice(0, 1).toUpperCase()
      : kind === 'venue'
        ? 'V'
        : 'P';

  const html = `
    <div style="
      width: 32px; height: 32px; border-radius: 999px;
      background: ${bg}; border: 2.5px solid ${stroke};
      color: ${kind === 'game' ? '#0E1A2B' : '#F3F5EE'};
      display: flex; align-items: center; justify-content: center;
      font-family: Outfit, sans-serif; font-weight: 800; font-size: 13px;
      box-shadow: 0 3px 10px rgba(0,0,0,0.35);
    ">${glyph}</div>
  `;
  return L.divIcon({
    html,
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -14],
  });
}

function createClusterIcon(count: number): L.DivIcon {
  const html = `
    <div style="
      width: 38px; height: 38px; border-radius: 999px;
      background: #0E1A2B; border: 2.5px solid #B8F34A;
      color: #B8F34A; display: flex; align-items: center; justify-content: center;
      font-family: Outfit, sans-serif; font-weight: 800; font-size: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.4);
    ">${count}</div>
  `;
  return L.divIcon({
    html,
    className: '',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
}

const youAreHereIcon = L.divIcon({
  html: `
    <div style="
      width: 22px; height: 22px; border-radius: 999px;
      background: #B8F34A; border: 3px solid #0E1A2B;
      box-shadow: 0 0 0 6px rgba(184, 243, 74, 0.25);
    "></div>
  `,
  className: '',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function MapController({
  center,
  onMoveEnd,
  onZoomChange,
}: {
  center: [number, number];
  onMoveEnd: (lat: number, lng: number) => void;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center[0], center[1]]);

  useMapEvents({
    moveend() {
      const c = map.getCenter();
      onMoveEnd(c.lat, c.lng);
      onZoomChange(map.getZoom());
    },
    zoomend() {
      onZoomChange(map.getZoom());
    },
  });

  return null;
}

export default function PitchMap({
  center,
  radiusKm = 10,
  pins,
  height = '440px',
  onSearchArea,
  onUseLocation,
}: {
  center: { lat: number; lng: number };
  radiusKm?: number;
  pins: MapPin[];
  height?: string;
  onSearchArea?: (lat: number, lng: number) => void;
  onUseLocation?: (lat: number, lng: number) => void;
}) {
  const [zoom, setZoom] = useState(12);
  const [movedCenter, setMovedCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  // Simple spatial grid clustering when zoomed out and many pins
  const displayItems = useMemo(() => {
    if (zoom >= 13 || pins.length <= 12) {
      return pins.map((p) => ({ type: 'single' as const, pin: p }));
    }
    const cellSize = zoom <= 11 ? 0.035 : 0.018;
    const buckets = new Map<string, MapPin[]>();
    for (const p of pins) {
      const key = `${Math.round(p.lat / cellSize)}:${Math.round(p.lng / cellSize)}`;
      const list = buckets.get(key) || [];
      list.push(p);
      buckets.set(key, list);
    }
    const items: Array<
      | { type: 'single'; pin: MapPin }
      | { type: 'cluster'; id: string; lat: number; lng: number; count: number; pins: MapPin[] }
    > = [];
    for (const [k, list] of buckets.entries()) {
      if (list.length === 1) {
        items.push({ type: 'single', pin: list[0] });
      } else {
        const avgLat = list.reduce((s, p) => s + p.lat, 0) / list.length;
        const avgLng = list.reduce((s, p) => s + p.lng, 0) / list.length;
        items.push({ type: 'cluster', id: k, lat: avgLat, lng: avgLng, count: list.length, pins: list });
      }
    }
    return items;
  }, [pins, zoom]);

  const handleUseGps = () => {
    if (!navigator.geolocation || !onUseLocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onUseLocation(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLocating(false);
        onUseLocation(center.lat, center.lng);
      },
      { timeout: 6000 }
    );
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[var(--line)]" style={{ height }}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={12}
        className="w-full h-full"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapController
          center={[center.lat, center.lng]}
          onMoveEnd={(lat, lng) => {
            if (Math.abs(lat - center.lat) > 0.005 || Math.abs(lng - center.lng) > 0.005) {
              setMovedCenter({ lat, lng });
            }
          }}
          onZoomChange={setZoom}
        />

        <Circle
          center={[center.lat, center.lng]}
          radius={radiusKm * 1000}
          pathOptions={{
            color: '#B8F34A',
            weight: 1.5,
            opacity: 0.7,
            fillColor: '#B8F34A',
            fillOpacity: 0.06,
          }}
        />

        <Marker position={[center.lat, center.lng]} icon={youAreHereIcon}>
          <Popup>
            <div className="text-xs font-semibold">You are here (search centre)</div>
          </Popup>
        </Marker>

        {displayItems.map((item) =>
          item.type === 'single' ? (
            <Marker
              key={`${item.pin.kind}-${item.pin.id}`}
              position={[item.pin.lat, item.pin.lng]}
              icon={createPinIcon(item.pin.kind, item.pin.sport)}
            >
              <Popup>
                <div className="min-w-[180px] space-y-1.5">
                  {item.pin.badge && (
                    <span className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#B8F34A] text-[#0E1A2B]">
                      {item.pin.badge}
                    </span>
                  )}
                  <p className="font-bold text-sm text-[var(--text)] m-0">{item.pin.title}</p>
                  {item.pin.subtitle && (
                    <p className="text-xs text-[var(--muted)] m-0">{item.pin.subtitle}</p>
                  )}
                  {item.pin.meta && (
                    <p className="text-xs font-semibold text-[var(--lime-text)] m-0">{item.pin.meta}</p>
                  )}
                  {item.pin.onAction && (
                    <button
                      type="button"
                      onClick={item.pin.onAction}
                      className="mt-1.5 w-full pp-btn-primary text-xs py-1.5 px-3"
                    >
                      {item.pin.actionLabel || 'Open'}
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          ) : (
            <Marker
              key={`cluster-${item.id}`}
              position={[item.lat, item.lng]}
              icon={createClusterIcon(item.count)}
            >
              <Popup>
                <div className="min-w-[190px] space-y-1.5">
                  <p className="font-bold text-xs uppercase text-[var(--lime-text)] m-0">
                    {item.count} nearby spots in this cluster
                  </p>
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {item.pins.slice(0, 5).map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate">{p.title}</span>
                        {p.onAction && (
                          <button
                            type="button"
                            onClick={p.onAction}
                            className="text-[var(--lime-text)] font-bold underline shrink-0"
                          >
                            View
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </Popup>
            </Marker>
          )
        )}
      </MapContainer>

      <div className="absolute top-3 right-3 z-[500] flex flex-col gap-2">
        {onUseLocation && (
          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="pp-card px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--lime)]"
          >
            <LocateFixed className="w-3.5 h-3.5 text-[var(--lime-text)]" />
            {locating ? 'Locating...' : 'Use my location'}
          </button>
        )}
        {onSearchArea && movedCenter && (
          <button
            type="button"
            onClick={() => {
              onSearchArea(movedCenter.lat, movedCenter.lng);
              setMovedCenter(null);
            }}
            className="pp-btn-primary text-xs py-1.5 px-3 shadow-md"
          >
            <Search className="w-3.5 h-3.5" />
            Search this area
          </button>
        )}
      </div>
    </div>
  );
}
