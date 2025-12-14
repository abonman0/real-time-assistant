import { Request, Response, NextFunction } from "express";
import { ApiError } from "./error.middleware";

/**
 * Authentication Middleware
 *
 * TODO: Implement JWT authentication
 * - Add JWT token generation
 * - Add JWT token verification
 * - Add refresh token mechanism
 * - Add token blacklisting for logout
 * - Add role-based access control
 */

// Extend Express Request to include user
/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      isGuest?: boolean;
    }
  }
}
/* eslint-enable @typescript-eslint/no-namespace */

// Mock authentication - just check for userId in headers/session
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // For now, we'll use a simple header-based auth
  const userId = req.headers["x-user-id"] as string;

  if (!userId) {
    throw new ApiError(401, "Authentication required");
  }

  req.userId = userId;
  next();
};

// Optional authentication - allows both authenticated and guest users
export const optionalAuth = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const userId = req.headers["x-user-id"] as string;
  const guestId = req.headers["x-guest-id"] as string;

  if (userId) {
    req.userId = userId;
  } else if (guestId) {
    req.userId = guestId;
    req.isGuest = true;
  }

  next();
};

// Guest-only routes
export const guestOnly = (req: Request, res: Response, next: NextFunction) => {
  if (!req.isGuest) {
    throw new ApiError(403, "This endpoint is only for guest users");
  }
  next();
};
