import express, { type Application, type Request, type Response } from "express"
import { authRouter } from "./modules/auth/auth.route";
import { errorMiddleware } from "./middleware/error.middleware";
import { eventsRouter } from "./modules/event/event.route";
import { logger } from "./middleware/logger";
import { bookingRouter } from "./modules/booking/booking.route";


const app : Application = express()


app.use(express.json())
app.use(express.text())
app.use(express.urlencoded({extended: true}))
app.use(logger)



app.use("/api/v1/auth", authRouter )
app.use("/api/v1/events",eventsRouter);
app.use("/api/v1/bookings",bookingRouter)



app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});


app.use(errorMiddleware)


export default app