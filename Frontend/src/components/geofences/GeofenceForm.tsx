import { useState } from 'react';
import type { FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { ApiError, getErrorMessage } from '../../services/ApiError';
import { saveGeofence } from '../../services/geofenceService';
import { inputFromForm, MAX_RADIUS_METERS, MIN_RADIUS_METERS, validateGeofenceInput } from '../../lib/geofenceForm';
import type { GeofenceFormState } from '../../lib/geofenceForm';
import { pushToast } from '../../store/toastStore';

interface GeofenceFormProps {
  geofenceId: string | null; // null = creating a new zone
  form: GeofenceFormState;
  onChange: (next: GeofenceFormState) => void;
  onClose: () => void;
}

function FieldError({ message }: { message: string | undefined }) {
  return message ? (
    <span className="fd-field__error" role="alert">
      {message}
    </span>
  ) : null;
}

export function GeofenceForm({ geofenceId, form, onChange, onClose }: GeofenceFormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function patch(next: Partial<GeofenceFormState>): void {
    onChange({ ...form, ...next });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const input = inputFromForm(form);
    const clientErrors = validateGeofenceInput(input);
    setErrors(clientErrors);
    setFormError(null);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(true);
    try {
      await saveGeofence(geofenceId, input);
      pushToast({ tone: 'success', title: 'Geofence saved', message: input.name });
      onClose();
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors); // server-side validation
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="fd-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <h2 className="fd-card__title">{geofenceId ? 'Edit geofence' : 'New geofence'}</h2>

      <label className="fd-field">
        <span>Name</span>
        <input className="fd-input" value={form.name} maxLength={60} onChange={(e) => patch({ name: e.target.value })} />
        <FieldError message={errors.name} />
      </label>

      <fieldset className="fd-field">
        <legend>Rule</legend>
        <label className="fd-radio">
          <input type="radio" name="rule" checked={form.rule === 'stay-inside'} onChange={() => patch({ rule: 'stay-inside' })} />
          Stay inside (alert when a vehicle leaves)
        </label>
        <label className="fd-radio">
          <input type="radio" name="rule" checked={form.rule === 'stay-outside'} onChange={() => patch({ rule: 'stay-outside' })} />
          Stay outside (alert when a vehicle enters)
        </label>
      </fieldset>

      <label className="fd-field">
        <span>Alert severity</span>
        <select
          className="fd-input"
          value={form.severity}
          onChange={(e) => patch({ severity: e.target.value === 'critical' ? 'critical' : 'warning' })}
        >
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
        </select>
      </label>

      <fieldset className="fd-field">
        <legend>Shape</legend>
        <div className="fd-tabs">
          <button type="button" className={`fd-tab${form.kind === 'circle' ? ' is-active' : ''}`} onClick={() => patch({ kind: 'circle' })}>
            Circle
          </button>
          <button type="button" className={`fd-tab${form.kind === 'polygon' ? ' is-active' : ''}`} onClick={() => patch({ kind: 'polygon' })}>
            Polygon
          </button>
        </div>
      </fieldset>

      {form.kind === 'circle' ? (
        <>
          <p className="fd-hint">Click the map to set the center.</p>
          <div className="fd-field-row">
            <label className="fd-field">
              <span>Latitude</span>
              <input className="fd-input" inputMode="decimal" value={form.centerLat} onChange={(e) => patch({ centerLat: e.target.value })} />
            </label>
            <label className="fd-field">
              <span>Longitude</span>
              <input className="fd-input" inputMode="decimal" value={form.centerLng} onChange={(e) => patch({ centerLng: e.target.value })} />
            </label>
          </div>
          <FieldError message={errors['shape.center']} />
          <label className="fd-field">
            <span>Radius (meters, {MIN_RADIUS_METERS}–{MAX_RADIUS_METERS.toLocaleString()})</span>
            <input className="fd-input" inputMode="numeric" value={form.radius} onChange={(e) => patch({ radius: e.target.value })} />
            <FieldError message={errors['shape.radiusMeters']} />
          </label>
        </>
      ) : (
        <>
          <p className="fd-hint">Click the map to add corner points (at least 3). {form.vertices.length} placed.</p>
          <div className="fd-actions">
            <button type="button" className="fd-btn fd-btn--sm" disabled={form.vertices.length === 0} onClick={() => patch({ vertices: form.vertices.slice(0, -1) })}>
              Undo last point
            </button>
            <button type="button" className="fd-btn fd-btn--sm" disabled={form.vertices.length === 0} onClick={() => patch({ vertices: [] })}>
              Clear points
            </button>
          </div>
          <FieldError message={errors['shape.vertices']} />
        </>
      )}

      <label className="fd-radio">
        <input type="checkbox" checked={form.enabled} onChange={(e) => patch({ enabled: e.target.checked })} />
        Enabled (the zone creates alerts)
      </label>

      {formError && (
        <p className="fd-inline-error" role="alert">
          {formError}
        </p>
      )}

      <div className="fd-actions">
        <button type="submit" className="fd-btn fd-btn--primary" disabled={saving}>
          {saving && <Loader2 size={14} className="fd-spin" aria-hidden="true" />} Save
        </button>
        <button type="button" className="fd-btn" onClick={onClose} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}
