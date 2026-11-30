import type { JwtPayload } from "jsonwebtoken";
import type { AuthenticatedUser, UserRole } from "../types/types";


declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser
    }
  }
}
