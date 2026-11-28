import { CalendarDays, RefreshCw } from 'lucide-react';
import { MapArea } from '../components/MapArea';
import { StateBlock } from '../components/StateBlock';
import { Card } from '../components/dashboard/Card';
import { MapCard } from '../components/dashboard/MapCard';
import { PerformanceCard } from '../components/dashboard/PerformanceCard';
import { PromoBanner } from '../components/dashboard/PromoBanner';
import { RecentTripsCard } from '../components/dashboard/RecentTripsCard';
import { RecentVehiclesTable } from '../components/dashboard/RecentVehiclesTable';
import { StatCard } from '../components/dashboard/StatCard';
import { MAP_LEGEND } from '../config/dashboardConfig';
import { useDashboardSummary } from '../hooks/useDashboardSummary';
import { buildStatCards } from '../lib/dashboardView';
import { toCurrentUser } from '../lib/user';
import { useStore } from '../store/createStore';
import { sessionStore } from '../store/sessionStore';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  return `${DAYS[date.getDay()]}, ${day} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function DashboardPage() {
  const now = new Date();
  const sessionUser = useStore(sessionStore, (state) => state.user);
  const { data, status, error, reload } = useDashboardSummary();
  const firstName = sessionUser ? toCurrentUser(sessionUser).firstName : '';

  const retry = (
    <button type="button" className="fd-btn fd-btn--sm" onClick={reload}>
      <RefreshCw size={14} aria-hidden="true" /> Try again
    </button>
  );
  const summaryState =
    status === 'error' && !data ? (
      <StateBlock kind="error" title="Could not load fleet summary" message={error ?? undefined} action={retry} />
    ) : (
      <StateBlock kind="loading" title="Loading…" />
    );

  return (
    <div className="fd-page">
      <div className="fd-welcome">
        <div>
          <h1>
            {getGreeting(now.getHours())}
            {firstName ? `, ${firstName}` : ''} <span aria-hidden="true">👋</span>
          </h1>
          <p>Here&apos;s what&apos;s happening with your fleet today.</p>
        </div>
        <div className="fd-date">
          <span>{formatDate(now)}</span>
          <CalendarDays size={18} aria-hidden="true" />
        </div>
      </div>

      <section className="fd-stats" aria-label="Fleet summary">
        {data
          ? buildStatCards(data.stats).map((card) => <StatCard key={card.id} data={card} />)
          : [0, 1, 2, 3].map((slot) => <div key={slot} className="fd-card fd-stat fd-skeleton" aria-hidden="true" />)}
      </section>

      <div className="fd-grid">
        <div className="fd-col">
          <MapCard legend={MAP_LEGEND}>
            <MapArea />
          </MapCard>
          {data ? (
            <RecentVehiclesTable vehicles={data.recentVehicles} />
          ) : (
            <Card title="Recent Vehicles">{summaryState}</Card>
          )}
        </div>

        <div className="fd-col">
          {data ? (
            <>
              <PerformanceCard data={data.performance} />
              <RecentTripsCard trips={data.recentTrips} />
            </>
          ) : (
            <Card title="Performance">{summaryState}</Card>
          )}
          <PromoBanner />
        </div>
      </div>
    </div>
  );
}
