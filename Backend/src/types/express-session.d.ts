import "express-session";
import type { SessionUser, UserRole } from "./contracts";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    userRole?: UserRole;
    userName?: string;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}
