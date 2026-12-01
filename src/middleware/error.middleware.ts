import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";


export const errorMiddleware = (error : Error, req : Request, res : Response, next : NextFunction) => {

    let statusCode = 500
    let message = "Internal Server Error"
    let errors : AppError["errors"]

    if(error instanceof AppError){
        statusCode = error.statusCode;
        message = error.message;
        errors = error.errors;
    }

    res.status(statusCode).json({
        success : false,
        message,
        ...(errors ? { errors } : {}),
    })
}