import type { LoadStatus, SessionUser } from '../types/api';
import { createStore } from './createStore';

export interface SessionState {
  user: SessionUser | null;
  status: LoadStatus;
  error: string | null;
}

export const sessionStore = createStore<SessionState>({ user: null, status: 'idle', error: null });
