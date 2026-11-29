import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";



const router = Router()




router.get("/test-auth", authMiddleware("attendee"), (req, res) => {
  res.send("Middleware reached");
});



export const eventsRouter = router