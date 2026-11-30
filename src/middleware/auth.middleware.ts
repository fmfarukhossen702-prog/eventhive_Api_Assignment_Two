import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import jwt from "jsonwebtoken";
import { config } from "../config/env";
import { pool } from "../config/db";
import type { AuthenticatedUser } from "../types/types";
// import type { UserRole } from "../types/types";

export const authMiddleware = (...roles : any  )=> {
    return async (req: Request, res: Response, next: NextFunction) => {
        // console.log(roles)
      try {
        //? Check of the token exist
        //? verify token
        //? check of the user exist
        //? if the usre status active

        const token = req.headers.authorization;
        if (!token) {
          throw new AppError(401, "Missing or invalid token");
        }

        const decode = jwt.verify(
          token,
          config.jwt_secret,
        ) as AuthenticatedUser

        const user = await pool.query(`SELECT * FROM users WHERE id=$1`, [
          decode.id,
        ]);

        if (user.rowCount === 0) {
          throw new AppError(404, "user not founded");
        }

        if(roles.length && !roles.includes(user.rows[0].role) ){
            throw new AppError(401, "Unauthorizd access!");
        }

        req.user = decode;
        // console.log(req);

        next();
      } catch (error) {
        next(error);
      }
    };
}