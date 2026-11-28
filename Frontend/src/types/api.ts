// Shared contract: REST envelopes. Every error response uses ApiErrorBody.
import type { AlertSeverity, AlertStatus } from './alert';

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'VALIDATION_FAILED'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNAVAILABLE'
  | 'INTERNAL';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string; // safe to show to the user
    fieldErrors?: Record<string, string>; // for VALIDATION_FAILED, keyed by field path
  };
}

export interface ListResponse<T> {
  items: T[];
  nextCursor: string | null; // null = no more pages
}

// Query string of GET /alerts
export interface AlertListQuery {
  status?: AlertStatus;
  severity?: AlertSeverity;
  limit?: number; // default 100, max 500
  cursor?: string;
}

export type UserRole = 'admin' | 'user';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

// Response of GET /auth/me
export interface SessionUser {
  id: string;
  name: string;
  role: UserRole;
}
