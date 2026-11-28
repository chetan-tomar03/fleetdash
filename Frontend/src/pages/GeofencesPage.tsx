import { useCallback, useMemo, useState } from 'react';
import { GeofenceForm } from '../components/geofences/GeofenceForm';
import { GeofenceList } from '../components/geofences/GeofenceList';
import { PageHeader } from '../components/layout/PageHeader';
import { MapArea } from '../components/MapArea';
import { Card } from '../components/dashboard/Card';
import { MAP_FALLBACK_CENTER } from '../config/constants';
import { useRole } from '../hooks/useSessionUser';
import { emptyForm, formFromGeofence, shapeFromForm } from '../lib/geofenceForm';
import type { GeofenceFormState } from '../lib/geofenceForm';
import { shapeBounds } from '../lib/geo';
import { requestMapFocus } from '../store/mapFocusStore';
import type { Geofence, LatLng } from '../types/geofence';

interface EditorState {
  id: string | null;
  form: GeofenceFormState;
}

export function GeofencesPage() {
  const canEdit = useRole() === 'admin';
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const draft = useMemo(() => (editor ? shapeFromForm(editor.form) : null), [editor]);

  // While the editor is open, map clicks set the circle center or add a polygon corner.
  const handlePick = useCallback((point: LatLng) => {
    setEditor((current) => {
      if (!current) return current;
      const { form } = current;
      return {
        ...current,
        form:
          form.kind === 'circle'
            ? { ...form, centerLat: point.lat.toFixed(5), centerLng: point.lng.toFixed(5) }
            : { ...form, vertices: [...form.vertices, point] },
      };
    });
  }, []);

  function showOnMap(zone: Geofence): void {
    setHighlightId(zone.id);
    const bounds = shapeBounds(zone.shape);
    const span = Math.max(bounds.maxLat - bounds.minLat, bounds.maxLng - bounds.minLng) * 1.8;
    requestMapFocus((bounds.minLat + bounds.maxLat) / 2, (bounds.minLng + bounds.maxLng) / 2, null, span);
  }

  return (
    <div className="fd-page fd-page--fill">
      <PageHeader
        title="Geofences"
        subtitle={canEdit ? 'Draw zones on the map. Vehicles that break a zone rule raise an alert.' : 'Zones that raise alerts when a vehicle breaks their rule. Only administrators can change them.'}
      />
      <div className="fd-live">
        <div className="fd-map-frame">
          <MapArea
            scrollZoom
            draft={draft}
            highlightGeofenceId={highlightId}
            onPickPoint={editor ? handlePick : undefined}
          />
        </div>
        <Card className="fd-livepanel" bodyClassName="fd-livepanel__body">
          {editor ? (
            <GeofenceForm
              key={editor.id ?? 'new'}
              geofenceId={editor.id}
              form={editor.form}
              onChange={(form) => setEditor({ ...editor, form })}
              onClose={() => setEditor(null)}
            />
          ) : (
            <GeofenceList
              canEdit={canEdit}
              highlightId={highlightId}
              onHighlight={showOnMap}
              onCreate={() => setEditor({ id: null, form: emptyForm(MAP_FALLBACK_CENTER) })}
              onEdit={(zone) => {
                showOnMap(zone);
                setEditor({ id: zone.id, form: formFromGeofence(zone, MAP_FALLBACK_CENTER) });
              }}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
