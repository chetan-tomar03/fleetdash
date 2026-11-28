import type { SessionUser, UserRole } from '../types/api';
import type { CurrentUser } from '../types/dashboard';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  user: 'Operator',
};

// Turns the API user into what the top bar and greeting need.
export function toCurrentUser(user: SessionUser): CurrentUser {
  const words = user.name.trim().split(/\s+/);
  return {
    name: user.name,
    firstName: words[0] ?? user.name,
    role: user.role,
    initials: words
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join(''),
  };
}
