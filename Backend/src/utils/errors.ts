import type { Response } from "express";
import type { ApiErrorBody, ApiErrorCode } from "../types/contracts";

export class AppError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function buildErrorBody(
  code: ApiErrorCode,
  message: string,
  fieldErrors?: Record<string, string>
): ApiErrorBody {
  return {
    error: {
      code,
      message,
      ...(fieldErrors && Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    },
  };
}

export function sendError(
  res: Response,
  status: number,
  code: ApiErrorCode,
  message: string,
  fieldErrors?: Record<string, string>
): Response {
  return res.status(status).json(buildErrorBody(code, message, fieldErrors));
}
