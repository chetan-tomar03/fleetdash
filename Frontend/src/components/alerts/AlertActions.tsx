import { Check, CheckCheck, Loader2, MapPin } from 'lucide-react';
import { useRole } from '../../hooks/useSessionUser';
import { locateAlertOnMap } from '../../lib/mapNavigation';
import { alertStore } from '../../store/alertStore';
import { useStore } from '../../store/createStore';
import { changeAlertStatus } from '../../services/alertService';
import type { GeofenceAlert } from '../../types/alert';

interface AlertActionsProps {
  alert: GeofenceAlert;
}

// Locate (everyone) · Acknowledge (everyone) · Resolve (admins only).
export function AlertActions({ alert }: AlertActionsProps) {
  const role = useRole();
  const pending = useStore(alertStore, (state) => state.pendingIds.includes(alert.id));

  const canAcknowledge = alert.status === 'active';
  const canResolve = role === 'admin' && alert.status !== 'resolved';

  return (
    <div className="fd-actions">
      <button type="button" className="fd-btn fd-btn--sm" onClick={() => locateAlertOnMap(alert)}>
        <MapPin size={14} aria-hidden="true" /> Locate
      </button>
      {canAcknowledge && (
        <button
          type="button"
          className="fd-btn fd-btn--sm"
          disabled={pending}
          onClick={() => void changeAlertStatus(alert.id, 'acknowledge')}
        >
          {pending ? <Loader2 size={14} className="fd-spin" aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
          Acknowledge
        </button>
      )}
      {canResolve && (
        <button
          type="button"
          className="fd-btn fd-btn--sm fd-btn--primary"
          disabled={pending}
          onClick={() => void changeAlertStatus(alert.id, 'resolve')}
        >
          {pending ? <Loader2 size={14} className="fd-spin" aria-hidden="true" /> : <CheckCheck size={14} aria-hidden="true" />}
          Resolve
        </button>
      )}
    </div>
  );
}
