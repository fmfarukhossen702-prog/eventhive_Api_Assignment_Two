import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { eventController } from './event.controller';



const router = Router()


router.post(
  "/",
  authMiddleware("organizer"),
  eventController.createEvent,
);
router.get("/",authMiddleware("attendee","organizer"),eventController.getAllEvents ); //*  all event get
router.get("/:id", authMiddleware("attendee", "organizer"), eventController.getSingleEvent) //* sinlge event get
router.patch("/:id",authMiddleware("organizer"), eventController.updatedEvent)
router.delete("/:id", authMiddleware("organizer"),eventController.deleteEvent );




export const eventsRouter = router