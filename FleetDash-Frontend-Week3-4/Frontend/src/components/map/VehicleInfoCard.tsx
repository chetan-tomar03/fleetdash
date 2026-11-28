import { X } from 'lucide-react';
import { useTick } from '../../hooks/useTick';
import { formatCoordinate } from '../../lib/geo';
import { isMoving, vehicleName } from '../../lib/vehicle';
import { alertStore } from '../../store/alertStore';
import { useStore } from '../../store/createStore';
import { telemetryStore } from '../../store/telemetryStore';
import { StatusBadge } from '../dashboard/StatusBadge';

interface VehicleInfoCardProps {
  vehicleId: number;
  onClose: () => void;
}

// Details of the vehicle the user clicked. Refreshes twice a second.
export function VehicleInfoCard({ vehicleId, onClose }: VehicleInfoCardProps) {
  useTick(500);
  const breach = useStore(alertStore, (state) => state.breaches.get(vehicleId));
  const vehicle = telemetryStore.getVehicle(vehicleId);

  return (
    <div className="map-info" onClick={(event) => event.stopPropagation()}>
      <div className="map-info__head">
        <strong>{vehicleName(vehicleId)}</strong>
        <button type="button" className="map-info__close" onClick={onClose} aria-label="Close vehicle details">
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      {vehicle ? (
        <dl>
          <div>
            <dt>Speed</dt>
            <dd>{isMoving(vehicle.speed) ? `${Math.round(vehicle.speed)} km/h` : 'Idle'}</dd>
          </div>
          <div>
            <dt>Position</dt>
            <dd>{formatCoordinate(vehicle.lat, vehicle.lng)}</dd>
          </div>
          <div>
            <dt>Geofence</dt>
            <dd>
              {breach === undefined ? (
                <StatusBadge tone="success">No open breach</StatusBadge>
              ) : (
                <StatusBadge tone={breach === 'active' ? 'error' : 'warning'}>
                  {breach === 'active' ? 'Breach: active' : 'Breach: acknowledged'}
                </StatusBadge>
              )}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="map-info__empty">This vehicle is not reporting right now.</p>
      )}
    </div>
  );
}
