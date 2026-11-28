import { Truck } from 'lucide-react';
import { NAV_ITEMS } from '../../config/dashboardConfig';
import { isRouteId } from '../../router/routes';
import { navigate, useRoute } from '../../router/useRoute';
import { alertStore } from '../../store/alertStore';
import { useStore } from '../../store/createStore';

export function SidebarNav() {
  const activeRoute = useRoute();
  const activeAlerts = useStore(alertStore, (state) => state.activeCount);

  return (
    <aside className="fd-sidebar">
      <div className="fd-logo">
        <span className="fd-logo__mark">
          <Truck size={22} aria-hidden="true" />
        </span>
        <span className="fd-logo__text">
          Fleet<span>Dash</span>
        </span>
      </div>

      <nav aria-label="Main navigation" className="fd-sidebar__nav">
        <ul className="fd-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeRoute;
            const route = isRouteId(item.id) && !item.disabled ? item.id : null;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`fd-nav__item${isActive ? ' is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  disabled={route === null}
                  title={route === null ? 'Coming soon' : undefined}
                  onClick={route ? () => navigate(route) : undefined}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                  {route === null && <small className="fd-nav__soon">Soon</small>}
                  {item.id === 'alerts' && activeAlerts > 0 && (
                    <span className="fd-nav__count" aria-label={`${activeAlerts} active alerts`}>
                      {activeAlerts > 99 ? '99+' : activeAlerts}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="fd-sidebar__footer">
        <p>
          Smarter Fleet.
          <br />
          Safer Journeys.
          <br />
          <span>Better Tomorrow.</span>
        </p>
        <div className="fd-sidebar__bar" />
      </div>
    </aside>
  );
}
