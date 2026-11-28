import { useState } from 'react';
import { Circle, Hexagon, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { StateBlock } from '../StateBlock';
import { StatusBadge } from '../dashboard/StatusBadge';
import { inputFromGeofence } from '../../lib/geofenceForm';
import { getErrorMessage } from '../../services/ApiError';
import { deleteGeofence, loadGeofences, saveGeofence } from '../../services/geofenceService';
import { geofenceStore } from '../../store/geofenceStore';
import { useStore } from '../../store/createStore';
import { pushToast } from '../../store/toastStore';
import type { Geofence } from '../../types/geofence';

interface GeofenceListProps {
  canEdit: boolean;
  highlightId: string | null;
  onHighlight: (geofence: Geofence) => void;
  onCreate: () => void;
  onEdit: (geofence: Geofence) => void;
}

export function GeofenceList({ canEdit, highlightId, onHighlight, onCreate, onEdit }: GeofenceListProps) {
  const items = useStore(geofenceStore, (state) => state.items);
  const status = useStore(geofenceStore, (state) => state.status);
  const error = useStore(geofenceStore, (state) => state.error);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function run(id: string, task: () => Promise<unknown>): Promise<void> {
    setBusyId(id);
    try {
      await task();
    } catch (failure) {
      pushToast({ tone: 'error', title: 'Action failed', message: getErrorMessage(failure) });
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  }

  function toggle(zone: Geofence): Promise<void> {
    return run(zone.id, () => saveGeofence(zone.id, { ...inputFromGeofence(zone), enabled: !zone.enabled }));
  }

  let body;
  if (status === 'error' && items.length === 0) {
    body = (
      <StateBlock
        kind="error"
        title="Could not load geofences"
        message={error ?? undefined}
        action={
          <button type="button" className="fd-btn fd-btn--sm" onClick={() => void loadGeofences()}>
            <RefreshCw size={14} aria-hidden="true" /> Try again
          </button>
        }
      />
    );
  } else if (status !== 'ready' && items.length === 0) {
    body = <StateBlock kind="loading" title="Loading geofences…" />;
  } else if (items.length === 0) {
    body = (
      <StateBlock
        kind="empty"
        title="No geofences yet"
        message={canEdit ? 'Create the first zone to start receiving breach alerts.' : 'An administrator has not created any zones.'}
      />
    );
  } else {
    body = (
      <ul className="fd-zonelist">
        {items.map((zone) => {
          const Icon = zone.shape.kind === 'circle' ? Circle : Hexagon;
          const busy = busyId === zone.id;
          return (
            <li key={zone.id} className={`fd-zone${highlightId === zone.id ? ' is-selected' : ''}`}>
              <button type="button" className="fd-zone__main" onClick={() => onHighlight(zone)} title="Show on map">
                <Icon size={16} aria-hidden="true" />
                <span>
                  <strong>{zone.name}</strong>
                  <small>
                    {zone.rule === 'stay-inside' ? 'Stay inside' : 'Stay outside'} ·{' '}
                    {zone.shape.kind === 'circle' ? `${Math.round(zone.shape.radiusMeters)} m radius` : `${zone.shape.vertices.length} points`}
                  </small>
                </span>
              </button>
              <StatusBadge tone={zone.severity === 'critical' ? 'error' : 'warning'}>{zone.severity}</StatusBadge>
              {canEdit ? (
                confirmId === zone.id ? (
                  <span className="fd-actions">
                    <button type="button" className="fd-btn fd-btn--sm fd-btn--danger" disabled={busy} onClick={() => void run(zone.id, () => deleteGeofence(zone.id))}>
                      Confirm delete
                    </button>
                    <button type="button" className="fd-btn fd-btn--sm" onClick={() => setConfirmId(null)}>
                      Cancel
                    </button>
                  </span>
                ) : (
                  <span className="fd-actions">
                    <label className="fd-switch" title={zone.enabled ? 'Enabled' : 'Disabled'}>
                      <input type="checkbox" checked={zone.enabled} disabled={busy} onChange={() => void toggle(zone)} aria-label={`Enable ${zone.name}`} />
                      <span />
                    </label>
                    <button type="button" className="fd-icon-btn fd-icon-btn--sm" onClick={() => onEdit(zone)} aria-label={`Edit ${zone.name}`}>
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                    <button type="button" className="fd-icon-btn fd-icon-btn--sm" onClick={() => setConfirmId(zone.id)} aria-label={`Delete ${zone.name}`}>
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </span>
                )
              ) : (
                <StatusBadge tone={zone.enabled ? 'success' : 'muted'}>{zone.enabled ? 'Enabled' : 'Disabled'}</StatusBadge>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div>
      <div className="fd-listhead">
        <h2 className="fd-card__title">Geofences</h2>
        {canEdit && (
          <button type="button" className="fd-btn fd-btn--primary fd-btn--sm" onClick={onCreate}>
            <Plus size={14} aria-hidden="true" /> New
          </button>
        )}
      </div>
      {body}
    </div>
  );
}
