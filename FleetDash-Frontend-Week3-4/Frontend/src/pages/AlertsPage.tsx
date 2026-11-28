import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { AlertsTable } from '../components/alerts/AlertsTable';
import { STATUS_LABEL } from '../components/alerts/AlertBadges';
import { Card } from '../components/dashboard/Card';
import { PageHeader } from '../components/layout/PageHeader';
import { StateBlock } from '../components/StateBlock';
import { ALERT_PAGE_SIZE } from '../config/constants';
import { useNow } from '../hooks/useNow';
import { loadAlerts } from '../services/alertService';
import { alertStore, markAlertsSeen } from '../store/alertStore';
import { useStore } from '../store/createStore';
import type { AlertFilters, AlertStatus, GeofenceAlert } from '../types/alert';

const DEFAULT_FILTERS: AlertFilters = { status: 'all', severity: 'all', query: '' };
const STATUS_TABS: AlertFilters['status'][] = ['all', 'active', 'acknowledged', 'resolved'];

function matches(alert: GeofenceAlert, filters: AlertFilters): boolean {
  if (filters.status !== 'all' && alert.status !== filters.status) return false;
  if (filters.severity !== 'all' && alert.severity !== filters.severity) return false;
  const query = filters.query.trim().toLowerCase();
  if (!query) return true;
  return [alert.vehicle.name, alert.vehicle.plate, alert.vehicle.driver ?? '', alert.zoneName].some((text) =>
    text.toLowerCase().includes(query),
  );
}

export function AlertsPage() {
  const alerts = useStore(alertStore, (state) => state.alerts);
  const status = useStore(alertStore, (state) => state.status);
  const error = useStore(alertStore, (state) => state.error);
  const now = useNow(30_000);
  const [filters, setFilters] = useState<AlertFilters>(DEFAULT_FILTERS);
  const [visible, setVisible] = useState(ALERT_PAGE_SIZE);

  // Looking at this page counts as "seen" (also for alerts that arrive while it is open).
  useEffect(() => {
    markAlertsSeen();
  }, [alerts]);

  const counts = useMemo(() => {
    const result: Record<AlertStatus, number> = { active: 0, acknowledged: 0, resolved: 0 };
    for (const alert of alerts) result[alert.status] += 1;
    return result;
  }, [alerts]);

  const filtered = useMemo(() => alerts.filter((alert) => matches(alert, filters)), [alerts, filters]);

  function updateFilters(next: AlertFilters): void {
    setFilters(next);
    setVisible(ALERT_PAGE_SIZE);
  }

  const tabCount = (tab: AlertFilters['status']): number => (tab === 'all' ? alerts.length : counts[tab]);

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
  } else if (alerts.length === 0) {
    body = <StateBlock kind="empty" title="No alerts yet" message="All vehicles are respecting their geofences." />;
  } else if (filtered.length === 0) {
    body = (
      <StateBlock
        kind="empty"
        title="No alerts match your filters"
        action={
          <button type="button" className="fd-btn fd-btn--sm" onClick={() => updateFilters(DEFAULT_FILTERS)}>
            Clear filters
          </button>
        }
      />
    );
  } else {
    body = (
      <>
        <AlertsTable alerts={filtered.slice(0, visible)} now={now} />
        <div className="fd-listfoot">
          <span>
            Showing {Math.min(visible, filtered.length)} of {filtered.length}
          </span>
          {visible < filtered.length && (
            <button type="button" className="fd-btn fd-btn--sm" onClick={() => setVisible((value) => value + ALERT_PAGE_SIZE)}>
              Show more
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="fd-page">
      <PageHeader
        title="Alerts"
        subtitle="Geofence breaches reported by your vehicles, newest first."
        actions={
          <button type="button" className="fd-btn" onClick={() => void loadAlerts()} disabled={status === 'loading'}>
            <RefreshCw size={14} className={status === 'loading' ? 'fd-spin' : undefined} aria-hidden="true" /> Refresh
          </button>
        }
      />

      <Card>
        <div className="fd-toolbar">
          <div className="fd-tabs" role="tablist" aria-label="Alert status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={filters.status === tab}
                className={`fd-tab${filters.status === tab ? ' is-active' : ''}`}
                onClick={() => updateFilters({ ...filters, status: tab })}
              >
                {tab === 'all' ? 'All' : STATUS_LABEL[tab]} <span className="fd-tab__count">{tabCount(tab)}</span>
              </button>
            ))}
          </div>
          <select
            className="fd-input"
            aria-label="Filter by severity"
            value={filters.severity}
            onChange={(event) => updateFilters({ ...filters, severity: event.target.value as AlertFilters['severity'] })}
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
          </select>
          <label className="fd-input fd-input--search">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Vehicle, plate, driver or zone"
              aria-label="Search alerts"
              value={filters.query}
              onChange={(event) => updateFilters({ ...filters, query: event.target.value })}
            />
          </label>
        </div>
        {status === 'error' && alerts.length > 0 && (
          <p className="fd-inline-error" role="alert">
            Could not refresh alerts: {error}
          </p>
        )}
        {body}
      </Card>
    </div>
  );
}
