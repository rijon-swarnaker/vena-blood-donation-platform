import { NextFunction, Request, Response } from "express";
import { ObjectId } from "mongodb";
import { createRemoteJWKSet, jwtVerify } from "jose";

import env from "../config/env.js";
import { UserCollection } from "../modules/user/user.model.js";

export const JWT_ISSUER = "vena-donor-network";
export const JWT_AUDIENCE = "vena-api";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const JWKS = createRemoteJWKSet(new URL("/api/auth/jwks", env.BETTER_AUTH_URL));

const unauthorized = (res: Response, message: string) =>
  res.status(401).json({ success: false, message });

/**
 * Verifies the Bearer JWT issued by Better Auth (EdDSA, public keys via the
 * auth server's JWKS endpoint), then loads the CURRENT user record from
 * MongoDB so role/status/blocked checks never trust stale token claims.
 */
export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authorization = req.header("Authorization");

  if (!authorization?.startsWith("Bearer ")) {
    unauthorized(res, "Authorization token is missing");
    return;
  }

  const token = authorization.slice("Bearer ".length).trim();
  if (!token) {
    unauthorized(res, "Authorization token is malformed");
    return;
  }

  let payload;
  try {
    ({ payload } = await jwtVerify(token, JWKS, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: ["EdDSA"],
    }));
  } catch (error) {
    const code = (error as { code?: string }).code;
    unauthorized(
      res,
      code === "ERR_JWT_EXPIRED"
        ? "Token has expired"
        : "Invalid or expired token",
    );
    return;
  }

  const subject = typeof payload.sub === "string" ? payload.sub : "";
  if (!subject) {
    unauthorized(res, "Invalid token");
    return;
  }

  // Subject is the authoritative identity: a well-formed subject that doesn't
  // match a user must NOT fall back to the email claim (a forged/ghost token
  // could otherwise borrow another user's identity by email).
  const user = ObjectId.isValid(subject)
    ? await UserCollection.findOne({ _id: new ObjectId(subject) })
    : typeof payload.email === "string"
      ? await UserCollection.findOne({ email: payload.email })
      : null;

  if (!user) {
    unauthorized(res, "User not found");
    return;
  }

  if (user.status === "blocked") {
    res.status(403).json({
      success: false,
      message: "Account is blocked",
    });
    return;
  }

  req.user = {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    image: user.image ?? null,
    role: user.role ?? "donor",
    status: user.status ?? "active",
  };
  next();
};
