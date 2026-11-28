import { AppLayout } from '../components/layout/AppLayout';
import { FullPageState } from '../components/FullPageState';
import { loadSession } from '../services/sessionService';
import { useStore } from '../store/createStore';
import { sessionStore } from '../store/sessionStore';
import { AlertsPage } from '../pages/AlertsPage';
import { DashboardPage } from '../pages/DashboardPage';
import { GeofencesPage } from '../pages/GeofencesPage';
import { LiveTrackingPage } from '../pages/LiveTrackingPage';
import { SettingsPage } from '../pages/SettingsPage';
import { VehiclesPage } from '../pages/VehiclesPage';
import { useRoute } from './useRoute';
import type { RouteId } from './routes';

const PAGES: Record<RouteId, () => JSX.Element> = {
  dashboard: DashboardPage,
  'live-tracking': LiveTrackingPage,
  vehicles: VehiclesPage,
  alerts: AlertsPage,
  geofences: GeofencesPage,
  settings: SettingsPage,
};

export function AppRoutes() {
  const route = useRoute();
  const status = useStore(sessionStore, (state) => state.status);
  const error = useStore(sessionStore, (state) => state.error);
  const hasUser = useStore(sessionStore, (state) => state.user !== null);

  // Keep the layout on screen during a later session refresh; block only when there is no user yet.
  if (!hasUser) {
    return status === 'error' ? (
      <FullPageState tone="error" title="Could not load your session" message={error ?? undefined} actionLabel="Try again" onAction={() => void loadSession()} />
    ) : (
      <FullPageState tone="loading" title="Loading FleetDash…" />
    );
  }

  const Page = PAGES[route];
  return (
    <AppLayout>
      <Page />
    </AppLayout>
  );
}
