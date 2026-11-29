import dotenv from "dotenv"
import type { SignOptions } from "jsonwebtoken";
import path from "node:path";

dotenv.config({
    path : path.join(process.cwd(),".env")
})

const jwtExpiresIn = process.env.JWT_EXPIRES_IN;
if (!jwtExpiresIn) {
  throw new Error("JWT_EXPIRES_IN is required");
}

export const config = {
  port: process.env.PORT,
  database_url: process.env.DATABASE_URL as string,
  jwt_secret: process.env.JWT_SECRET as string,
  jwt_expires_in: jwtExpiresIn as NonNullable<SignOptions["expiresIn"]>,
};