import type { SessionUser, UserRole } from '../types/api';

const STORAGE_KEY = 'fleetdash.mockRole';

export function getMockRole(): UserRole {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'user' ? 'user' : 'admin';
  } catch {
    return 'admin'; // storage blocked (private mode)
  }
}

export function setMockRole(role: UserRole): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, role);
  } catch {
    // Role will reset on reload; nothing else to do.
  }
}

export function getMockUser(): SessionUser {
  return getMockRole() === 'admin'
    ? { id: 'u-admin', name: 'Arjun Kumar R.', role: 'admin' }
    : { id: 'u-user', name: 'Meera Nair', role: 'user' };
}
