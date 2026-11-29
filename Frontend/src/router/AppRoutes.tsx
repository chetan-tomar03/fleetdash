import { AppLayout } from '../components/layout/AppLayout';
import { FullPageState } from '../components/FullPageState';
import { useStore } from '../store/createStore';
import { sessionStore } from '../store/sessionStore';
import { AlertsPage } from '../pages/AlertsPage';
import { DashboardPage } from '../pages/DashboardPage';
import { GeofencesPage } from '../pages/GeofencesPage';
import { LiveTrackingPage } from '../pages/LiveTrackingPage';
import { LoginPage } from '../pages/LoginPage';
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
  const hasUser = useStore(sessionStore, (state) => state.user !== null);

  // Keep the layout on screen during a later session refresh; block only when there is no user yet.
  if (!hasUser) {
    if (status === 'loading') {
      return <FullPageState tone="loading" title="Loading FleetDash…" />;
    }
    return <LoginPage />;
  }

  const Page = PAGES[route];
  return (
    <AppLayout>
      <Page />
    </AppLayout>
  );
}
