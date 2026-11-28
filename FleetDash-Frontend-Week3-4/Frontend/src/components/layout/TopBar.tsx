import { useState } from 'react';
import type { FormEvent } from 'react';
import { Bell, ChevronDown, Search } from 'lucide-react';
import { ConnectionBadge } from '../ConnectionBadge';
import { ROLE_LABELS, toCurrentUser } from '../../lib/user';
import { navigate } from '../../router/useRoute';
import { alertStore } from '../../store/alertStore';
import { connectionStore } from '../../store/connectionStore';
import { useStore } from '../../store/createStore';
import { searchStore } from '../../store/searchStore';
import { sessionStore } from '../../store/sessionStore';

export function TopBar() {
  const status = useStore(connectionStore, (state) => state.status);
  const sessionUser = useStore(sessionStore, (state) => state.user);
  const activeAlerts = useStore(alertStore, (state) => state.activeCount);
  const unseen = useStore(alertStore, (state) => state.unseen);
  const [query, setQuery] = useState('');

  const user = sessionUser ? toCurrentUser(sessionUser) : null;

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    searchStore.setState({ query: query.trim() });
    navigate('vehicles');
  }

  return (
    <header className="fd-topbar">
      <form className="fd-search" role="search" onSubmit={handleSearch}>
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          placeholder="Search vehicles (e.g. Truck-12)…"
          aria-label="Search vehicles"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </form>

      <div className="fd-topbar__right">
        <ConnectionBadge status={status} />
        <button
          type="button"
          className={`fd-icon-btn${unseen > 0 ? ' has-new' : ''}`}
          aria-label={activeAlerts > 0 ? `Alerts: ${activeAlerts} active` : 'Alerts: none active'}
          onClick={() => navigate('alerts')}
        >
          <Bell size={20} aria-hidden="true" />
          {activeAlerts > 0 && <span className="fd-icon-btn__count">{activeAlerts > 99 ? '99+' : activeAlerts}</span>}
        </button>
        <button type="button" className="fd-user" onClick={() => navigate('settings')} aria-label="Account and settings">
          <span className="fd-user__avatar">{user ? user.initials : '…'}</span>
          <span className="fd-user__meta">
            <strong>{user ? user.name : 'Loading…'}</strong>
            <small>{user ? ROLE_LABELS[user.role] : ''}</small>
          </span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
