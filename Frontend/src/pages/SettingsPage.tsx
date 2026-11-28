import { PageHeader } from '../components/layout/PageHeader';
import { ConnectionBadge } from '../components/ConnectionBadge';
import { Card } from '../components/dashboard/Card';
import { env } from '../config/env';
import { ROLE_LABELS } from '../lib/user';
import { loadSession } from '../services/sessionService';
import { connectionStore } from '../store/connectionStore';
import { useStore } from '../store/createStore';
import { sessionStore } from '../store/sessionStore';
import type { UserRole } from '../types/api';

// Development only: lets you try the admin and operator screens without a login.
async function switchMockRole(role: UserRole): Promise<void> {
  const { setMockRole } = await import('../mock/mockSession');
  setMockRole(role);
  await loadSession();
}

export function SettingsPage() {
  const status = useStore(connectionStore, (state) => state.status);
  const user = useStore(sessionStore, (state) => state.user);

  return (
    <div className="fd-page">
      <PageHeader title="Settings" subtitle="Your account and how this app is connected." />
      <div className="fd-settings">
        <Card title="Account">
          <dl className="fd-kv">
            <div><dt>Name</dt><dd>{user?.name ?? '—'}</dd></div>
            <div><dt>Role</dt><dd>{user ? ROLE_LABELS[user.role] : '—'}</dd></div>
          </dl>
          <p className="fd-hint">
            Admins can create, edit and delete geofences and resolve alerts. Operators can view everything and acknowledge alerts.
          </p>
          {env.useMock && (
            <div className="fd-actions">
              <span className="fd-hint">Mock mode: switch role</span>
              <button type="button" className={`fd-btn fd-btn--sm${user?.role === 'admin' ? ' fd-btn--primary' : ''}`} onClick={() => void switchMockRole('admin')}>
                Admin
              </button>
              <button type="button" className={`fd-btn fd-btn--sm${user?.role === 'user' ? ' fd-btn--primary' : ''}`} onClick={() => void switchMockRole('user')}>
                Operator
              </button>
            </div>
          )}
        </Card>
        <Card title="Connection">
          <dl className="fd-kv">
            <div><dt>Data source</dt><dd>{env.useMock ? 'Mock data (development)' : 'Backend'}</dd></div>
            <div><dt>Live status</dt><dd><ConnectionBadge status={status} /></dd></div>
            <div><dt>Socket.io URL</dt><dd>{env.useMock ? 'not used in mock mode' : env.socketUrl}</dd></div>
            <div><dt>REST API URL</dt><dd>{env.useMock ? 'not used in mock mode' : env.apiUrl}</dd></div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
