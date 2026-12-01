import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";

const router = Router()


router.post( "/", authMiddleware("attendee", "organizer"), bookingController.bookEventTickets );
router.get("/", authMiddleware(),bookingController.getUserBookings)
router.patch("/:id/cancel", authMiddleware(), bookingController.cancelBooking)


export const bookingRouter = router