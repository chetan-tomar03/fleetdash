import { useMemo } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useNow } from '../../hooks/useNow';
import { loadAlerts } from '../../services/alertService';
import { navigate } from '../../router/useRoute';
import { alertStore } from '../../store/alertStore';
import { useStore } from '../../store/createStore';
import { Card } from '../dashboard/Card';
import { StateBlock } from '../StateBlock';
import { AlertCard } from './AlertCard';

const PANEL_LIMIT = 20;

// Live list of unresolved alerts, shown beside the map on the Live Tracking screen.
export function AlertsPanel() {
  const alerts = useStore(alertStore, (state) => state.alerts);
  const status = useStore(alertStore, (state) => state.status);
  const error = useStore(alertStore, (state) => state.error);
  const activeCount = useStore(alertStore, (state) => state.activeCount);
  const now = useNow(30_000);

  const open = useMemo(() => alerts.filter((alert) => alert.status !== 'resolved').slice(0, PANEL_LIMIT), [alerts]);

  let body;
  if (status === 'error' && alerts.length === 0) {
    body = (
      <StateBlock
        kind="error"
        title="Could not load alerts"
        message={error ?? undefined}
        action={
          <button type="button" className="fd-btn fd-btn--sm" onClick={() => void loadAlerts()}>
            <RefreshCw size={14} aria-hidden="true" /> Try again
          </button>
        }
      />
    );
  } else if (status !== 'ready' && alerts.length === 0) {
    body = <StateBlock kind="loading" title="Loading alerts…" />;
  } else if (open.length === 0) {
    body = <StateBlock kind="empty" title="All clear" message="No open geofence breaches." />;
  } else {
    body = (
      <ul className="fd-alertlist" aria-live="polite">
        {open.map((alert) => (
          <AlertCard key={alert.id} alert={alert} now={now} />
        ))}
      </ul>
    );
  }

  return (
    <Card
      title="Live Alerts"
      titleExtra={activeCount > 0 ? <span className="fd-count-pill">{activeCount} active</span> : undefined}
      action={
        <button type="button" className="fd-link" onClick={() => navigate('alerts')}>
          View all <ArrowRight size={14} aria-hidden="true" />
        </button>
      }
      className="fd-livepanel"
      bodyClassName="fd-livepanel__body"
    >
      {body}
    </Card>
  );
}
