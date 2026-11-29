import { useState } from 'react';
import type { FormEvent } from 'react';
import { Loader2, ShieldCheck, Truck, User } from 'lucide-react';
import { ApiError, getErrorMessage } from '../services/ApiError';
import { login, quickLoginRole } from '../services/sessionService';
import '../styles/pages.css';

export function LoginPage() {
  const [email, setEmail] = useState('admin@fleetdash.com');
  const [password, setPassword] = useState('admin123');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(getErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuick(role: 'admin' | 'user'): Promise<void> {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await quickLoginRole(role);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fd-fullpage" style={{ justifyContent: 'center' }}>
      <div
        className="fd-card"
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: '32px 28px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
          borderRadius: '12px',
          background: 'var(--fd-card, #102a43)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div
            style={{
              display: 'inline-flex',
              padding: '10px',
              borderRadius: '12px',
              background: 'var(--fd-primary, #38bdf8)',
              color: '#061525',
              marginBottom: '12px',
            }}
          >
            <Truck size={28} aria-hidden="true" />
          </div>
          <h1 style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: 700 }}>
            Fleet<span style={{ color: 'var(--fd-primary, #38bdf8)' }}>Dash</span>
          </h1>
          <p style={{ margin: 0, color: 'var(--fd-muted, #8299b0)', fontSize: '13px' }}>
            Real-Time Telemetry & Geofence Operations
          </p>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <p className="fd-hint" style={{ marginBottom: '8px', textAlign: 'center' }}>
            Instant Seminar Demo Access:
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              type="button"
              className="fd-btn fd-btn--primary fd-btn--sm"
              disabled={submitting}
              onClick={() => void handleQuick('admin')}
              title="Sign in as Administrator"
            >
              <ShieldCheck size={14} aria-hidden="true" /> Demo Admin
            </button>
            <button
              type="button"
              className="fd-btn fd-btn--sm"
              disabled={submitting}
              onClick={() => void handleQuick('user')}
              title="Sign in as Operator"
            >
              <User size={14} aria-hidden="true" /> Demo Operator
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            margin: '20px 0',
            color: 'var(--fd-muted, #8299b0)',
            fontSize: '12px',
          }}
        >
          <div style={{ flex: 1, height: '1px', background: 'var(--fd-border, #24435d)' }} />
          <span>OR SIGN IN</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--fd-border, #24435d)' }} />
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="fd-form">
          <label className="fd-field">
            <span>Email</span>
            <input
              className="fd-input"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. admin@fleetdash.com"
            />
          </label>

          <label className="fd-field">
            <span>Password</span>
            <input
              className="fd-input"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {errorMsg && (
            <p className="fd-inline-error" role="alert" style={{ textAlign: 'center' }}>
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="fd-btn fd-btn--primary"
            style={{ width: '100%', marginTop: '8px', padding: '10px' }}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="fd-spin" aria-hidden="true" /> Signing in…
              </>
            ) : (
              'Sign In to FleetDash'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
