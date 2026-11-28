import { useStore } from '../store/createStore';
import { sessionStore } from '../store/sessionStore';
import type { UserRole } from '../types/api';

// Least privilege: until the session is loaded the user counts as a normal user.
export function useRole(): UserRole {
  return useStore(sessionStore, (state) => state.user?.role ?? 'user');
}
