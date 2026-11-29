import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_CAMPUS, LOCATION_CATEGORY_LABELS, type CampusLocation, type CampusLocationCategory, type GeoPoint } from '@campus/shared';
import { ExternalLink, MapPin, Phone } from 'lucide-react';

const TILE_URL =
  (import.meta.env.VITE_MAP_TILE_URL as string | undefined)?.trim() ||
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

const CATEGORY_VISUALS: Record<CampusLocationCategory, { emoji: string; color: string }> = {
  security_office: { emoji: '🛡️', color: '#1F5FAE' },
  medical: { emoji: '⛑️', color: '#B42318' },
  safe_zone: { emoji: '✅', color: '#167A43' },
  emergency_exit: { emoji: '🚪', color: '#8A5A00' },
  building: { emoji: '🏢', color: '#526170' },
  emergency_point: { emoji: '📞', color: '#087F8C' },
};

const iconCache = new Map<string, L.DivIcon>();

function locationIcon(category: CampusLocationCategory): L.DivIcon {
  const cached = iconCache.get(category);
  if (cached) return cached;
  const visual = CATEGORY_VISUALS[category] ?? CATEGORY_VISUALS.building;
  const icon = L.divIcon({
    className: 'campus-marker',
    html: `<div style="width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:${visual.color};color:#fff;font-size:15px;box-shadow:0 2px 8px rgba(16,24,40,.35);border:2px solid #fff">${visual.emoji}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
  iconCache.set(category, icon);
  return icon;
}

const userIcon = L.divIcon({
  className: 'user-marker',
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#087F8C;border:3px solid #fff;box-shadow:0 0 0 4px rgba(8,127,140,.25)"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function AutoFit({ locations, user }: { locations: CampusLocation[]; user?: GeoPoint | null }) {
  const map = useMap();
  useEffect(() => {
    const points: [number, number][] = locations.map((location) => [location.lat, location.lng]);
    if (user) points.push([user.lat, user.lng]);
    if (points.length === 0) {
      map.setView([DEFAULT_CAMPUS.lat, DEFAULT_CAMPUS.lng], DEFAULT_CAMPUS.zoom);
      return;
    }
    if (points.length === 1) {
      map.setView(points[0], 17);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 18 });
  }, [map, locations, user]);
  return null;
}

function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    let frame = 0;
    const invalidate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    };
    const observer = new ResizeObserver(invalidate);
    observer.observe(container);
    invalidate();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [map]);
  return null;
}

export interface MapViewProps {
  locations: CampusLocation[];
  userLocation?: GeoPoint | null;
  selectedId?: string | null;
  onSelect?: (location: CampusLocation) => void;
  height?: number | string;
}

export function MapView({ locations, userLocation, selectedId, onSelect, height = 440 }: MapViewProps) {
  const center = useMemo<[number, number]>(() => {
    const envLat = Number(import.meta.env.VITE_CAMPUS_LAT);
    const envLng = Number(import.meta.env.VITE_CAMPUS_LNG);
    return [
      Number.isFinite(envLat) && envLat ? envLat : DEFAULT_CAMPUS.lat,
      Number.isFinite(envLng) && envLng ? envLng : DEFAULT_CAMPUS.lng,
    ];
  }, []);

  return (
    <div
      className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-line bg-surface"
      style={{ height, maxHeight: '70vh' }}
    >
      <MapContainer
        center={center}
        zoom={DEFAULT_CAMPUS.zoom}
        scrollWheelZoom
        style={{ height: '100%', width: '100%' }}
        aria-label="Interactive campus safety map"
      >
        <TileLayer
          url={TILE_URL}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <AutoFit locations={locations} user={userLocation} />
        <AutoResize />
        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
            <Popup>
              <strong>Your location</strong>
              <div className="text-xs text-muted">Live position from your device</div>
            </Popup>
          </Marker>
        )}
        {locations.map((location) => (
          <Marker
            key={location.id}
            position={[location.lat, location.lng]}
            icon={locationIcon(location.category)}
            eventHandlers={{ click: () => onSelect?.(location) }}
            zIndexOffset={selectedId === location.id ? 1000 : 0}
          >
            <Popup>
              <div className="min-w-[180px] space-y-1">
                <p className="text-sm font-semibold text-ink">{location.name}</p>
                <p className="text-xs font-medium text-brand-700">
                  {LOCATION_CATEGORY_LABELS[location.category] ?? location.category}
                </p>
                {location.description && <p className="text-xs text-muted">{location.description}</p>}
                {location.phone && (
                  <a href={`tel:${location.phone}`} className="flex items-center gap-1 text-xs font-medium text-brand-700">
                    <Phone className="h-3 w-3" aria-hidden /> {location.phone}
                  </a>
                )}
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-xs font-medium text-brand-700"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden /> Directions
                </a>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      <span className="sr-only">
        <MapPin aria-hidden /> Use the map to find security offices, medical facilities and safe zones.
      </span>
    </div>
  );
}
