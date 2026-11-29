import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import User from "../models/User";
import { sendError } from "../utils/errors";
import { serializeUser } from "../utils/serializers";

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const userId = req.session?.userId;
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required. Please sign in.");
    return;
  }

  const user = await User.findById(userId);
  if (!user) {
    req.session.destroy(() => {});
    sendError(res, 401, "UNAUTHENTICATED", "Session is no longer valid. Please sign in again.");
    return;
  }

  req.user = serializeUser(user);
  req.session.userRole = user.role;
  req.session.userName = user.name;
  next();
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const role = req.user?.role ?? req.session?.userRole;
  if (role !== "admin") {
    sendError(res, 403, "FORBIDDEN", "Only administrators can do this.");
    return;
  }
  next();
}
