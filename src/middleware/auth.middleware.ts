import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { AppError } from "../utils/AppError";
import type { UserRole } from "../modules/auth/auth.interface";

const VALID_ROLES: UserRole[] = ["attendee", "organizer"];

export const verifyToken: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization?.trim();
  if (!header) throw new AppError("Authentication token is missing", 401);

  // dui format: "Bearer <token>" ar "<token>"
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : header;
  if (!token) throw new AppError("Authentication token is missing", 401);

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, config.jwt_secret);
  } catch {
    throw new AppError("Invalid or expired token", 401);
  }

  if (
    typeof decoded !== "object" ||
    decoded === null ||
    !("id" in decoded) ||
    !("role" in decoded)
  ) {
    throw new AppError("Invalid or expired token", 401);
  }

  const id = Number(decoded.id);
  const role = decoded.role as UserRole;
  if (!Number.isInteger(id) || !VALID_ROLES.includes(role)) {
    throw new AppError("Invalid or expired token", 401);
  }

  req.user = decoded as JwtPayload;
  next();
};

export const verifyRole = (...roles: UserRole[]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) throw new AppError("Authentication token is missing", 401);
    if (!roles.includes(req.user.role)) {
      throw new AppError("Forbidden: You don't have access!", 403);
    }
    next();
  };
};
