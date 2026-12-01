import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import jwt from "jsonwebtoken";
import { config } from "../config/env";
import { pool } from "../config/db";
import type { UserRole } from "../types/types";

const isUserRole = (role: unknown): role is UserRole =>
  role === "attendee" || role === "organizer";

export const authMiddleware = (...roles: UserRole[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
      try {
        const authorization = req.get("Authorization");
        const bearerMatch = authorization?.match(/^Bearer\s+(.+)$/i);
        const token = bearerMatch
          ? bearerMatch[1]?.trim()
          : authorization?.trim();
        if (!token) {
          throw new AppError(401, "Missing or invalid token");
        }

        let decoded: unknown;
        try {
          decoded = jwt.verify(token, config.jwt_secret);
        } catch {
          throw new AppError(401, "Missing or invalid token");
        }

        if (
          typeof decoded !== "object" ||
          decoded === null ||
          !("id" in decoded) ||
          typeof decoded.id !== "number" ||
          !("role" in decoded) ||
          !isUserRole(decoded.role)
        ) {
          throw new AppError(401, "Missing or invalid token");
        }

        const userResult = await pool.query(
          "SELECT id, role FROM users WHERE id = $1",
          [decoded.id]
        );
        const user = userResult.rows[0];

        if (!user || !isUserRole(user.role)) {
          throw new AppError(401, "Missing or invalid token");
        }

        if (roles.length > 0 && !roles.includes(user.role)) {
          throw new AppError(403, "Forbidden");
        }

        req.user = { id: Number(user.id), role: user.role };

        next();
      } catch (error) {
        next(error);
      }
    };
}