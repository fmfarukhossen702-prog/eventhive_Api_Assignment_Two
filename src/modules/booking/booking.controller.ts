import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { bookingService } from "./booking.service";

const bookEventTickets =async ( req: Request, res: Response,  next: NextFunction ) =>{
  try {
    if ( !req.user){
       throw new AppError(401, "Missing or invalid token");
    }

    const booking = await bookingService.bookEventTicketsService( req.body, req.user.id )

    res.status(201).json({
      success : true,
      message : "Tickets booked successfully",
      data : booking,
    })
  } catch (error) {
    next(error);
  }
}

const getUserBookings = async(req : Request, res : Response, next : NextFunction)=> {
    try {
        if(!req.user){
            throw new AppError(401, "Missing or invalid token")
        }

        const booking = await bookingService.getUserBookingsService(req.user.id)

        res.status(200).json({
            success : true,
            message : "Bookings retrieved successfully",
            data : booking
        })
        
    } catch (error) {
        next(error)
    }
}


const cancelBooking = async(req : Request , res : Response, next : NextFunction)=>{
    try {
        if(!req.user){
            throw new AppError(401, "Missing or invalid token")
        }
        const booking = await bookingService.cancelBooking(req.params.id as string, req.user.id)
        
        res.status(200).json({
          success: true,
          message: "Booking cancelled successfully",
          data: booking,
        });
        
    } catch (error) {
        next(error)
    }
}




export const bookingController = {
  bookEventTickets,
  getUserBookings,
  cancelBooking,
};