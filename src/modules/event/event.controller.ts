import type { NextFunction, Request, Response } from "express";
import { eventService } from "./event.service";
import { AppError } from "../../utils/AppError";




const createEvent = async (req : Request, res : Response, next : NextFunction) => { 
  
    try {
        // const result = await eventService.createEventService(req.body)
       // id and role
    //    console.log(req.user)
       if(!req.user){
        throw new AppError(401,"Missing or invalid token")
       }

       const event = await eventService.createEventService(req.body, req.user.id)

       res.status(201).json({success : true, message : "Event created successfully", data : event})
         
    } catch (error) {
        next(error)
    }

}


//TODO : all event get
const getAllEvents = async ( req : Request, res : Response, next : NextFunction)=>{

    try {
        const search = req.query.search
        if(search !== undefined && typeof search !== "string"  ){
            throw new AppError(400, "Search must be a string")
        }
        const events = await eventService.getAllEventsService(search)
        res.status(200).json({
            success : true,
            message : "Events retrieved successfully",
            data : events
        })
    } catch (error) {
        next(error)
    }
}

//TODO : SINGLE EVENT GET
const getSingleEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => { 
    const {id} = req.params
    try {
        const result = await eventService.getSingleEventService(id as string)
       res.status(200).json({
        success : true,
        message : "Event retrieved successfully",
        data : result
       })
        
    } catch (error) {
        next(error)
    }
};


// TODO : updated event
const updatedEvent = async(req : Request, res : Response, next : NextFunction) => {

    try {
        if(!req.user){
            throw new AppError(401, "Missing or invalid token")
        }
        const event = await eventService.updatedEventService(req.params.id as string, req.user.id, req.body)
        res.status(200).json({
            success : true,
            message : "Event updated successfully",
            data : event
        })
     
    } catch (error) {
        next(error)
    }
}

//TODO : DELETE
const deleteEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {

    

    try {
          if(!req.user){
        throw new AppError(401, "user not founded")
    }
 await eventService.deleteEventService(req.params.id as string, req.user.id)

    res.status(200).json({
        success : true,
        message : "Event deleted successfully",
        data : null
    })
    } catch (error) {
        next(error)
    }
  

};




export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updatedEvent,
  deleteEvent,
};