import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { eventController } from "./event.controller";



const router = Router()


router.post(
  "/created",
  authMiddleware("organizer"),
  eventController.createEvent,
);
router.get("/",eventController.getAllEvents ); //*  all event get
router.get("/:id", eventController.getSingleEvent) //* sinlge event get
// router.patch("/:id",authMiddleware("organizer"), eventController.updatedEvent)

// router.get(
//   "/test-auth",
//   authMiddleware( "attendee"),
//   (req, res) => {
//     res.send("Middleware reached");
//     console.log(req.user)
//   },
// );



export const eventsRouter = router