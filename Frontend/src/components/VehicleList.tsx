import { MAX_LIST_ROWS } from '../config/constants';
import { useEffect, useState } from 'react';
import { request } from '../services/httpClient';
import { useTick } from '../hooks/useTick';
import { locateVehicleOnMap } from '../lib/mapNavigation';
import { isMoving } from '../lib/vehicle';
import type { ConnectionStatus, VehicleFilters } from '../types/telemetry';

interface VehicleListProps {
  filters: VehicleFilters;
  status: ConnectionStatus;
}

export function VehicleList({ filters, status }: VehicleListProps) {
  useTick(1000);
  const [fleet, setFleet] = useState<Array<{ id: number; name: string; registration: string; latitude: number | null; longitude: number | null; speedKmh: number | null; status: string }>>([]);
  useEffect(() => { let active = true; const load = async () => { try { const response = await request<{ items: typeof fleet }>('GET', '/vehicles'); if (active) setFleet(response.items); } catch { if (active) setFleet([]); } }; void load(); const timer = window.setInterval(load, 5000); return () => { active = false; window.clearInterval(timer); }; }, []);

  const query = filters.query.trim().toLowerCase();
  const rows = fleet.filter(v => {
    const moving = (v.speedKmh ?? 0) > 2;
    if (filters.status === 'moving' && !moving) return false;
    if (filters.status === 'idle' && moving) return false;
    return !query || `${v.name} ${v.registration}`.toLowerCase().includes(query);
  }).slice(0, MAX_LIST_ROWS).map(v => ({ id: v.id, lat: v.latitude ?? NaN, lng: v.longitude ?? NaN, speed: v.speedKmh ?? 0, name: v.name, registration: v.registration, status: v.status }));
  const matches = fleet.filter(v => !query || `${v.name} ${v.registration}`.toLowerCase().includes(query)).length;

  // Error state
  if (status === 'error' && fleet.length === 0) {
    return (
      <div className="state state-error">
        Cannot reach the telemetry server. Retrying automatically…
      </div>
    );
  }

  // Loading state
  if (fleet.length === 0) {
    return <div className="state">No backend vehicle records are available.</div>;
  }

  // Empty state
  if (matches === 0) {
    return <div className="state">No vehicles match your filters.</div>;
  }

  // Success state
  return (
    <div className="vehicle-list-wrap">
      <p className="list-count">
        Showing {rows.length} of {matches} vehicles
      </p>
      <ul className="vehicle-list">
        {rows.map((vehicle) => (
          <li key={vehicle.id}>
            <button
              type="button"
              className="vehicle-row"
              onClick={() => Number.isFinite(vehicle.lat) && Number.isFinite(vehicle.lng) && locateVehicleOnMap(vehicle.id, vehicle.lat, vehicle.lng)}
              title="Show on map"
            >
              <div>
                <strong>{vehicle.name}</strong><div className="muted">{vehicle.registration} · {Number.isFinite(vehicle.lat) && Number.isFinite(vehicle.lng) ? `${vehicle.lat.toFixed(4)}, ${vehicle.lng.toFixed(4)}` : 'GPS unavailable'}</div>
              </div>
              <span className={`pill ${isMoving(vehicle.speed) ? 'pill-moving' : 'pill-idle'}`}>
                {vehicle.status} · {vehicle.speed == null ? 'Speed unavailable' : isMoving(vehicle.speed) ? `${Math.round(vehicle.speed)} km/h` : 'Idle'}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}