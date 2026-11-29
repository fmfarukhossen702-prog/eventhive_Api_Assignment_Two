import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";




const signupUserController = async (req : Request, res : Response, next : NextFunction ) => {
    try {
        const result = await authService.signupUser(req.body)

        res.status(201).json({
          success: true,
          message: "User registered successfully",
          data : result.rows[0]
        });
    } catch (error) {
       next(error)
  
    }
    

}



const loginUserController = async ( req : Request, res : Response, next : NextFunction) => {
    try {
        
        const result = await authService.loginUser(req.body)
        res.status(200).json({
          success: true,
          message: "Login successful",
          data : result
        });
        
    } catch (error) {
        next(error)
    }

}

export const authController = {
    signupUserController,loginUserController
}