import { NextFunction, Request, Response } from "express";
import status from "http-status";
import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";
import AppError from "../errorHelpers/AppError.js";

export interface AdminJwtPayload extends JwtPayload {
  email: string;
  role: "admin";
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminJwtPayload;
}

/**
 * Verifies the Bearer JWT in the Authorization header and ensures the caller
 * holds the admin role.
 */
export const requireAdmin = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    next(new AppError(status.UNAUTHORIZED, "Authentication required"));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError(status.UNAUTHORIZED, "Authentication required"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AdminJwtPayload;
    if (!decoded || decoded.role !== "admin" || !decoded.email) {
      next(new AppError(status.FORBIDDEN, "Forbidden: admin access required"));
      return;
    }

    req.admin = decoded;
    next();
  } catch {
    next(new AppError(status.UNAUTHORIZED, "Invalid or expired token"));
  }
};
