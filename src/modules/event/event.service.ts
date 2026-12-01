
import { AppError } from "../../utils/AppError";
import type { CreatedEventRecord, UpdateEventType } from "./event.interface";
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
    if(typeof price !== "number" || !Number.isFinite(price) || price < 0){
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
const getSingleEventService = async (id : string)=>{
    const eventId = Number(id)
    if(!Number.isInteger(eventId) || eventId <= 0){
        throw new AppError(400, "Invalid event id")
    }

    const event = await eventRepository.getSingleEventRepository(eventId)
    if(!event){throw new AppError(404, "Event not found")}
    return event
}


//TODO : updated event
const updatedEventService = async (id : string, organizerId : number, payload : unknown) =>{
    const eventId = Number(id)
    if(!Number.isInteger(eventId) || eventId <= 0){
        throw new AppError(400, "Invalid event id")
    }
    if(typeof payload !== "object" || payload === null || Array.isArray(payload)){
        throw new AppError(400, "Validation failure")
    }
    
    const body = payload as Record<string, unknown>
    const allowedFields =  ["title", "description", "category", "date", "location", "total_seats", "price"]


    const errors : {field : string, message : string}[ ]=[]

    const keys = Object.keys(body)
    if(keys.length === 0){throw new AppError(400, "At least one field is required")}
    for(const key of keys){
        if(!allowedFields.includes(key)){errors.push({field : key, message : "Field cannot be updated"})}
    }

    if (errors.length > 0) {
      throw new AppError(400, "Validation failure", errors);
    }

const updates : UpdateEventType = {}
//string validation
for(const field of ["title", "description", "category", "location"] as const){
    if(body[field] !== undefined){
        if(typeof body[field] !== "string" || !body[field].trim()){
            throw new AppError(400, `${field} cannot be empty`)
        }  
        updates[field] = body[field].trim()
    }
}
// date validation 
  if ( body.date !== undefined) {
    if ( typeof body.date !== "string" ||
      Number.isNaN(Date.parse(body.date))
    ){ throw new AppError(400, "Invalid date")}
    updates.date = body.date;
  }

  //  Total seats validation
  if ( body.total_seats !== undefined ) {
    if ( typeof body.total_seats !== "number" ||
      !Number.isInteger(body.total_seats) ||
      body.total_seats <= 0
    ) {
      throw new AppError(400, "Invalid total seats");
    }

    updates.total_seats = body.total_seats;
  }

  //Price validation
  if (body.price !== undefined) {
    if ( typeof body.price !== "number" || !Number.isFinite(body.price) ||  body.price < 0) {
      throw new AppError(400, "Invalid price");
    }

    updates.price = body.price;
  }
  //  Repository call
  const result = await eventRepository.updateEventRepository(
    eventId,
    organizerId,
    updates
  );

  if ( result.status === "not_found" ) {
    throw new AppError(404, "Event not found");
  }
  if( result.status === "forbidden"){
    throw new AppError( 403, "You do not own this event");
  }
  if ( result.status === "seats_exceeded") {
    throw new AppError( 400, "Total seats cannot be less than tickets sold");
  }

  return result.event;
};

//TODO : DELETE EVENT 
const deleteEventService = async(id : string, organizerId : number)=> {

    const eventId = Number(id)
    if(!Number.isInteger(eventId) || eventId<=0){ throw new AppError(400, "Invalid event id")}
    const result = await eventRepository.deleteEventRepository(eventId,organizerId)
    
    if(result.status === "not_found"){
        throw new AppError(404, "Event not found")
    }
    if(result.status === "forbidden"){
        throw new AppError(403, "you do not own this event")
    }
    if( result.status === "has_confirmed_bookings"){
        throw new AppError(400, "Event has confirmed bookings")
    }
   
   
    return result

}




export const eventService = {
  createEventService,
  getAllEventsService,
  getSingleEventService,
  updatedEventService,
  deleteEventService,
};