import type { ApiErrorCode } from '../types/api';

export class ApiError extends Error {
  readonly status: number; // HTTP status, 0 when the server could not be reached
  readonly code: ApiErrorCode;
  readonly fieldErrors: Record<string, string>;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
