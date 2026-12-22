import { NextFunction, Request, Response } from "express";

import type { AuthenticatedUser } from "./auth.middleware.js";

/**
 * Role guard — must run AFTER `requireAuth`, which attaches the verified
 * DB user (current role from MongoDB) to `req.user`.
 */
export const requireRole =
  (...roles: AuthenticatedUser["role"][]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource",
      });
      return;
    }

    next();
  };
