import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User";
import { requireAuth } from "../middleware/auth";
import { sendError } from "../utils/errors";
import { serializeUser } from "../utils/serializers";
import { validateLoginInput, validateRegisterInput } from "../utils/validation";

const router = Router();

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

router.post("/register", async (req: Request, res: Response) => {
  const { fieldErrors, value } = validateRegisterInput(req.body);
  if (!value || Object.keys(fieldErrors).length > 0) {
    sendError(
      res,
      422,
      "VALIDATION_FAILED",
      "Please fix the highlighted fields.",
      fieldErrors
    );
    return;
  }

  const existing = await User.findOne({ email: value.email });
  if (existing) {
    sendError(
      res,
      409,
      "CONFLICT",
      "An account with this email already exists."
    );
    return;
  }

  const hashedPassword = await bcrypt.hash(value.password, 10);
  const user = await User.create({
    name: value.name,
    email: value.email,
    password: hashedPassword,
    role: value.role,
  });

  req.session.userId = String(user._id);
  req.session.userRole = user.role;
  req.session.userName = user.name;
  await saveSession(req);

  res.status(201).json(serializeUser(user));
});

router.post("/login", async (req: Request, res: Response) => {
  const { fieldErrors, value } = validateLoginInput(req.body);
  if (!value || Object.keys(fieldErrors).length > 0) {
    sendError(
      res,
      422,
      "VALIDATION_FAILED",
      "Please fix the highlighted fields.",
      fieldErrors
    );
    return;
  }

  const user = await User.findOne({ email: value.email });
  if (!user) {
    sendError(res, 401, "UNAUTHENTICATED", "Invalid email or password.");
    return;
  }

  const passwordMatches = await bcrypt.compare(value.password, user.password);
  if (!passwordMatches) {
    sendError(res, 401, "UNAUTHENTICATED", "Invalid email or password.");
    return;
  }

  req.session.userId = String(user._id);
  req.session.userRole = user.role;
  req.session.userName = user.name;
  await saveSession(req);

  res.status(200).json(serializeUser(user));
});

router.get("/me", requireAuth, (req: Request, res: Response) => {
  res.status(200).json(req.user);
});

router.post("/logout", (req: Request, res: Response) => {
  req.session.destroy((err) => {
    if (err) {
      sendError(res, 500, "INTERNAL", "Could not log out cleanly.");
      return;
    }
    res.clearCookie("fleetdash.sid");
    res.status(200).json({ ok: true });
  });
});

export default router;
