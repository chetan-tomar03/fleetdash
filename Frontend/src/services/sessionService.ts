import { env } from '../config/env';
import { sessionStore } from '../store/sessionStore';
import type { SessionUser, UserRole } from '../types/api';
import { getApi } from './api';
import { getErrorMessage } from './ApiError';
import { request } from './httpClient';

export async function loadSession(): Promise<void> {
  sessionStore.setState({ status: 'loading', error: null });
  try {
    const api = await getApi();
    sessionStore.setState({ user: await api.getCurrentUser(), status: 'ready', error: null });
  } catch (error) {
    sessionStore.setState({ user: null, status: 'error', error: getErrorMessage(error) });
  }
}

export async function login(email: string, password: string): Promise<SessionUser> {
  sessionStore.setState({ status: 'loading', error: null });
  try {
    const user = await request<SessionUser>('POST', '/auth/login', {
      body: { email, password },
    });
    sessionStore.setState({ user, status: 'ready', error: null });
    return user;
  } catch (error) {
    sessionStore.setState({ user: null, status: 'error', error: getErrorMessage(error) });
    throw error;
  }
}

export async function quickLoginRole(role: UserRole): Promise<SessionUser> {
  if (env.useMock) {
    const { setMockRole } = await import('../mock/mockSession');
    setMockRole(role);
    await loadSession();
    const user = sessionStore.getState().user;
    if (!user) throw new Error('Could not set mock role');
    return user;
  }

  const credentials =
    role === 'admin'
      ? { email: 'admin@fleetdash.com', password: 'admin123' }
      : { email: 'user@fleetdash.com', password: 'user123' };

  return login(credentials.email, credentials.password);
}

export async function logout(): Promise<void> {
  if (env.useMock) {
    sessionStore.setState({ user: null, status: 'idle', error: null });
    return;
  }
  try {
    await request<void>('POST', '/auth/logout');
  } catch {
    // Ignore network failure on logout
  } finally {
    sessionStore.setState({ user: null, status: 'idle', error: null });
  }
}
