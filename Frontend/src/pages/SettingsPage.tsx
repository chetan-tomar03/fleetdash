import { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { ConnectionBadge } from '../components/ConnectionBadge';
import { Card } from '../components/dashboard/Card';
import { env } from '../config/env';
import { ROLE_LABELS } from '../lib/user';
import { logout, quickLoginRole } from '../services/sessionService';
import { connectionStore } from '../store/connectionStore';
import { useStore } from '../store/createStore';
import { sessionStore } from '../store/sessionStore';
import type { UserRole } from '../types/api';

export function SettingsPage() {
  const status = useStore(connectionStore, (state) => state.status);
  const user = useStore(sessionStore, (state) => state.user);
  const [switching, setSwitching] = useState(false);

  async function handleSwitchRole(role: UserRole): Promise<void> {
    setSwitching(true);
    try {
      await quickLoginRole(role);
    } finally {
      setSwitching(false);
    }
  }

  async function handleLogout(): Promise<void> {
    setSwitching(true);
    try {
      await logout();
    } finally {
      setSwitching(false);
    }
  }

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
          <div className="fd-actions" style={{ marginTop: '12px' }}>
            <span className="fd-hint">Switch active role:</span>
            <button
              type="button"
              className={`fd-btn fd-btn--sm${user?.role === 'admin' ? ' fd-btn--primary' : ''}`}
              disabled={switching}
              onClick={() => void handleSwitchRole('admin')}
            >
              Admin
            </button>
            <button
              type="button"
              className={`fd-btn fd-btn--sm${user?.role === 'user' ? ' fd-btn--primary' : ''}`}
              disabled={switching}
              onClick={() => void handleSwitchRole('user')}
            >
              Operator
            </button>
            <button
              type="button"
              className="fd-btn fd-btn--sm"
              disabled={switching}
              onClick={() => void handleLogout()}
              style={{ marginLeft: 'auto' }}
            >
              Sign out
            </button>
          </div>
        </Card>
        <Card title="Connection">
          <dl className="fd-kv">
            <div><dt>Data source</dt><dd>{env.useMock ? 'Mock data (development)' : 'Real Backend (REST + Socket.io)'}</dd></div>
            <div><dt>Live status</dt><dd><ConnectionBadge status={status} /></dd></div>
            <div><dt>Socket.io URL</dt><dd>{env.useMock ? 'not used in mock mode' : env.socketUrl}</dd></div>
            <div><dt>REST API URL</dt><dd>{env.useMock ? 'not used in mock mode' : env.apiUrl}</dd></div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
