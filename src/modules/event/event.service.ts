
import { AppError } from "../../utils/AppError";
import type { CreatedEventRecord } from "./event.interface";
import { eventRepository } from "./event.repository";





const createEventService =async( payload : unknown, organizerId : number )=> {

    //* validation failure
    if(typeof payload !== "object" || payload === null || Array.isArray(payload)){
        throw new AppError(400, "Validation failure")
    }
    const body = payload as Record<string, unknown>
    const title = typeof body.title === "string" ? body.title.trim() : ""
    const description = typeof body.description ==="string" ? body.description.trim() : ""
    const category = typeof body.category === "string" ? body.category.trim() : ""
    const location = typeof body.location === "string" ? body.location.trim() : ""
    const date = typeof body.date === "string" ? body.date : ""
    const total_seats = body.total_seats
    const price = body.price;

    const errors :{field : string, message : string}[] =[]
    if(!title) {errors.push({ field: "title", message: "Title is required" });}
    if(!description){errors.push({field : "description", message : "Description is required"})}
    if(!category){errors.push({field : "category", message : "Category is required"})}
    if(!location) {errors.push({field : "location", message : "Location is required"})}
    if (
      typeof total_seats !== "number" ||
      !Number.isInteger(total_seats) ||
      total_seats <= 0
    ) {
      errors.push({
        field: "total_seats",
        message: "Total seats must be a positive integer",
      });
    }
    if(!date || Number.isNaN(Date.parse(date))){
        errors.push({field : "date", message : "A valid date is required"})
    }
    if(typeof price !== "number" || !Number.isFinite(price) || price <=0){
        errors.push({field : "price" , message : "Price must be zero or greater"})
    }
    if(errors.length > 0){throw new AppError(400, "Validation failure", errors)}
    //* validation failure

    const event: CreatedEventRecord = {
      title,
      description,
      category,
      date,
      location,
      total_seats : total_seats as number,
      available_seats : total_seats as number,
      price : price as number,
      organizer_id : organizerId
    };
    return eventRepository.createdEventRepository(event)


}

//TODO :  ger all events 
const getAllEventsService = async(search ?: string)=>{
const eventSearch = search?.trim() || undefined
return eventRepository.getAllEventsRepository(eventSearch);
}

//TODO : get single event 
const gerSingleEventService = (id : string)=>{
    const eventId = Number(id)
    if(!Number.isInteger(eventId) || eventId <= 0){
        throw new AppError(400, "Invalid event id")
    }

    const event =  eventRepository.getSingleEventRepository(eventId)
    if(!event){throw new AppError(404, "Event not found")}
    return event
}


//TODO : updated event
// const updatedEventService = async (id : string, organizerId : number, payload : unknown) =>{
//     const eventId = Number(id)
//     if(!Number.isInteger(eventId) || eventId <= 0){
//         throw new AppError(400, "Invalid event id")
//     }
//     if(typeof payload !== "object" || payload === null || Array.isArray(payload)){
//         throw new AppError(400, "Validation failure")
//     }
    
//     const body = payload as Record<string, unknown>
//     const allowedFields =  ["title", "description", "category", "date", "location", "total_seats", "price"]

//     const errors : {filed : string, message : string}[ ]=[]
//     const keys = Object.keys(body)
//     if(keys.length === 0){throw new AppError(400, "At least one field is required")}

// }


export const eventService = {
  createEventService,
  getAllEventsService,
  gerSingleEventService,
//   updatedEventService,
};